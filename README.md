# tigerGCS
> # Bu branch nedir, neden var?
> 

 1. Çünkü Mavlink'in JS kütüphanesi kendi içinde sorunlar barındırıyor.
 2. Çünkü görüntü aktarımı için Next.js uygulamasına dahil olmayan bir server istedim geliştirme esnasında.
 3. Çünkü elinizde Pixhawk olmasa dahi bilgisayarınızda sahte bir Mavlink yayını başlatabilmeniz için var.

# Yapılması gerekenler.

 1. Fake MAVLINK klasöründe bulunan fakeMavlink.py ile 14550. portta yayın başlatabilirsiniz. kodun içinde detaylı yorumlar mevcut bir kısmını ben bir kısmını AI yazdı tüm gerekli bilgiler orada.
 2. decodeNsend.py Mavlink bağlantısını 14550. porttan dinlemenize, decode etmenize ve Next.js ile websocket kullanarak realtime data-transfer sağlamanıza yarıyor. 
**Çalıştırmak için aynı klasörde bu komutu kullanın:**
    `uvicorn decodeNsend:app --reload`
