/* Dedicated notification-only service worker. No caching, credentials or booking data. */
const scopeParams=new URL(self.location.href).searchParams;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
self.addEventListener("push",event=>{
 event.waitUntil(self.registration.showNotification("Hotel updates | تحديثات الفندق",{
  body:"Open your account to view updates. افتح حسابك لعرض التحديثات.",
  tag:"hotel-update"
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=new URL("/book",self.location.origin);
 for(const key of ["companyId","propertyId"]){
  const value=scopeParams.get(key);
  if(value&&uuid.test(value))target.searchParams.set(key,value);
 }
 event.waitUntil(self.clients.openWindow(target.href));
});
