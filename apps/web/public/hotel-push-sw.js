self.addEventListener("push",event=>event.waitUntil(self.registration.showNotification("عروض الفنادق | Hotel deals",{body:"اكتشف العروض الجديدة في بوابة النزيل · Explore new hotel offers.",tag:"hotel-deals"})));
self.addEventListener("notificationclick",event=>{
 const url=new URL("/book",self.location.origin);
 const data=event.notification.data;
 if(event.notification.tag==="stay-nearby" && data?.hotel && data?.group){
  url.searchParams.set("hotel",data.hotel);
  url.searchParams.set("group",data.group);
 }
 event.notification.close();
 event.waitUntil(self.clients.openWindow(url.href));
});
