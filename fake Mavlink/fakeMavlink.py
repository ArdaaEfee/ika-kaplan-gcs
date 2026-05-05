import time
import random
import math
from pymavlink import mavutil

TARGET_IP = '127.0.0.1'
TARGET_PORT = 14550

SYSTEM_ID = 1
COMPONENT_ID = mavutil.mavlink.MAV_COMP_ID_AUTOPILOT1

HEARTBEAT_RATE_HZ = 1
DATA_STREAM_RATE_HZ = 5

latitude = 38.4237
longitude = 27.1428
altitude_msl = 100.0
altitude_agl = 100.0
heading = 0
ground_speed = 10.0
climb_rate = 0.5
roll = 0.0
pitch = 0.0
battery_voltage = 16800
battery_remaining = 98.0

def get_mavlink_connection():
    connection_string = f'udpout:{TARGET_IP}:{TARGET_PORT}'
    print(f"Starting MAVLink UDP broadcast to {connection_string}")
    master = mavutil.mavlink_connection(connection_string, source_system=SYSTEM_ID)
    return master

def run_simulator(master):
    global latitude, longitude, altitude_agl, altitude_msl, heading, roll, pitch, battery_remaining, climb_rate
    start_time = time.time()
    last_heartbeat_time = start_time
    last_data_stream_time = start_time

    print("Simulation running... Press Ctrl+C to stop.")

    while True:
        try:
            current_time = time.time()
            time_boot_ms = int((current_time - start_time) * 1000)

            if current_time - last_heartbeat_time >= (1.0 / HEARTBEAT_RATE_HZ):
                master.mav.heartbeat_send(
                    mavutil.mavlink.MAV_TYPE_QUADROTOR,
                    mavutil.mavlink.MAV_AUTOPILOT_GENERIC,
                    mavutil.mavlink.MAV_MODE_FLAG_STABILIZE_ENABLED | mavutil.mavlink.MAV_MODE_FLAG_GUIDED_ENABLED,
                    0,
                    mavutil.mavlink.MAV_STATE_ACTIVE
                )
                last_heartbeat_time = current_time

            if current_time - last_data_stream_time >= (1.0 / DATA_STREAM_RATE_HZ):
                # Update state
                heading = (heading + 0.2) % 360
                climb_rate = math.sin(time.time() / 10) * 0.5
                altitude_agl += climb_rate * (1.0 / DATA_STREAM_RATE_HZ)
                altitude_msl = altitude_agl + 10

                rad_heading = math.radians(heading)
                lat_movement = (ground_speed * math.cos(rad_heading)) * (1.0 / DATA_STREAM_RATE_HZ) / 111111
                lon_movement = (ground_speed * math.sin(rad_heading)) * (1.0 / DATA_STREAM_RATE_HZ) / (111111 * math.cos(math.radians(latitude)))
                latitude += lat_movement + random.uniform(-0.000001, 0.000001)
                longitude += lon_movement + random.uniform(-0.000001, 0.000001)

                roll = math.radians(-15 if (heading - int(heading)) > 0 else 0)
                pitch = math.radians(2)

                if battery_remaining > 0:
                    battery_remaining -= 0.005

                master.mav.global_position_int_send(
                    time_boot_ms,
                    int(latitude * 1e7),
                    int(longitude * 1e7),
                    0, # alt
                    0, # relative_alt
                    int(ground_speed * 100),
                    0, # vx
                    0, # vy
                    int(heading * 100)
                )
                master.mav.attitude_send(
                    time_boot_ms, roll, pitch, math.radians(heading), 0.0, 0.0, 0.0
                )
                master.mav.vfr_hud_send(
                    ground_speed, ground_speed, int(heading), 0, 0, 0
                )
                master.mav.sys_status_send(
                    0, 0, 0, 500, battery_voltage, -1, int(battery_remaining),
                    0, 0, 0, 0, 0, 0
                )
                master.mav.gps_raw_int_send(
                    time_boot_ms,
                    3, # 3D fix
                    int(latitude * 1e7),
                    int(longitude * 1e7),
                    0, # alt
                    random.randint(110, 180), # eph in cm (1.1m - 1.8m accuracy)
                    150, # epv
                    int(ground_speed * 100),
                    65535, # cog
                    random.randint(14, 18) # satellites
                )
                master.mav.scaled_pressure_send(
                    time_boot_ms,
                    1000.0, 
                    1000.0, 
                    int((24.0 + random.uniform(-0.5, 0.5)) * 100) # temp in cdeg
                )
                master.mav.radio_status_send(
                    random.randint(92, 100), # rssi
                    0, # remrssi
                    0, # txbuf
                    0, # noise
                    random.randint(18, 30), # remnoise (repurposed for latency ms)
                    0, # rxerrors
                    0  # fixed
                )

                last_data_stream_time = current_time
                print(f"Sent: Speed={ground_speed:.1f}m/s, Bat={battery_remaining:.1f}%, Sat={16}")

            time.sleep(0.01)

        except KeyboardInterrupt:
            print("\nSimulation stopped by user.")
            break
        except Exception as e:
            print(f"An error occurred: {e}")
            break

if __name__ == "__main__":
    try:
        mavutil.mavlink
    except ImportError:
        print("Error: pymavlink library not found.")
        exit(1)
    mav_conn = get_mavlink_connection()
    run_simulator(mav_conn)
