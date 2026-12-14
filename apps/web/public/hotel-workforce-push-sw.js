/* Generic workforce alerts only; no data or token in notifications. */
const params=new URL(self.location.href).searchParams;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
self.addEventListener("push",event=>event.waitUntil(self.registration.showNotification("Work updates | تحديثات العمل",{body:"Open your work account to view updates. افتح حساب العمل لعرض التحديثات.",tag:"hotel-workforce-update"})));
self.addEventListener("notificationclick",event=>{event.notification.close();const target=new URL("/attendance",self.location.origin);for(const key of ["companyId","propertyId"]){const value=params.get(key);if(value&&uuid.test(value))target.searchParams.set(key,value);}event.waitUntil(self.clients.openWindow(target.href));});
