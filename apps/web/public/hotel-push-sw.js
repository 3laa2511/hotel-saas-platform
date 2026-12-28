self.addEventListener("push",event=>event.waitUntil(self.registration.showNotification("عروض الفنادق | Hotel deals",{body:"اكتشف العروض الجديدة في بوابة النزيل · Explore new hotel offers.",tag:"hotel-deals"})));
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil(self.clients.openWindow(new URL("/book",self.location.origin).href));});
