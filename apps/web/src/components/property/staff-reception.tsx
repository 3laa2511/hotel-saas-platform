import { useState, useEffect } from "react";
import { bookingCashier } from "@/services/live-workspace";
import { receptionAccess } from "@/lib/booking-cashier";
import { RoomDesk } from "./room-desk";
import { OperationalFinance } from "./operational-finance";
import { Button } from "@/components/ui/button";
export function StaffReception({
  token,
  companyId,
  propertyId,
  ar,
  expire,
}: {
  token: string;
  companyId: string;
  propertyId: string;
  ar: boolean;
  expire: () => void;
}) {
  const [access, set] = useState<boolean>(),
    [failed, fail] = useState(false),
    [version, retry] = useState(0),
    [shift, toggle] = useState(false);
  useEffect(() => {
    let live = true;
    void bookingCashier(token, { companyId, propertyId }, { op: "access" })
      .then((r) => {
        if (live) set(receptionAccess.parse(r).reception);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [token, companyId, propertyId, version]);
  if (failed)
    return (
      <Button
        variant="outline"
        onClick={() => {
          fail(false);
          retry((n) => n + 1);
        }}
      >
        {ar
          ? "تعذّر التحقق من صلاحيات الاستقبال. إعادة المحاولة"
          : "Reception access unavailable. Retry"}
      </Button>
    );
  if (!access) return null;
  const scope = { companyId, propertyId };
  return (
    <section className="space-y-3">
      <Button variant="outline" onClick={() => toggle(!shift)}>
        {shift
          ? ar
            ? "العودة للاستقبال"
            : "Back to reception"
          : ar
            ? "وردية الصندوق"
            : "Cashier shift"}
      </Button>
      {shift && <OperationalFinance view="shift" ar={ar} token={token} scope={scope} />}
      <div hidden={shift}>
        <RoomDesk
          staff
          owner={false}
          ar={ar}
          token={token}
          scope={scope}
          expire={expire}
          navigate={() => toggle(true)}
        />
      </div>
    </section>
  );
}
