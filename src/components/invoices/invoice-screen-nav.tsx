import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FileText, Receipt, Layers, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

let lastInvoiceNavIndicator: { left: number; width: number } | null = null;

export function InvoiceScreenNav() {
  const location = useLocation();
  const pathname = location.pathname;

  const tabs = [
    { label: "All Invoices", href: "/invoices", icon: FileText, exact: true },
    { label: "Single Invoice", href: "/invoices/single", icon: Receipt },
    { label: "Bulk Invoice", href: "/invoices/bulk", icon: Layers },
    { label: "Recurring Invoice", href: "/invoices/recurring", icon: Clock },
  ];

  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; opacity: number }>(() =>
    lastInvoiceNavIndicator
      ? { left: lastInvoiceNavIndicator.left, width: lastInvoiceNavIndicator.width, opacity: 1 }
      : { left: 0, width: 0, opacity: 0 }
  );

  useEffect(() => {
    const updateIndicator = () => {
      const activeTab = tabs.find((tab) =>
        tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
      );
      const el = activeTab ? tabRefs.current[activeTab.href] : null;
      if (el) {
        const next = { left: el.offsetLeft, width: el.offsetWidth };
        lastInvoiceNavIndicator = next;
        setIndicator({ ...next, opacity: 1 });
      }
    };
    const raf = requestAnimationFrame(updateIndicator);
    window.addEventListener("resize", updateIndicator);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateIndicator);
    };
  }, [pathname]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div className="relative inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#ECEBF6]/80 border border-[#E2E0F0] p-1">
        {/* Smoothly gliding white active pill */}
        <div
          aria-hidden="true"
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: `${indicator.width}px`,
            opacity: indicator.opacity,
          }}
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-white border border-[#E6E4F0] shadow-xs transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />

        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              to={tab.href}
              ref={(node) => {
                tabRefs.current[tab.href] = node;
              }}
              className={`relative z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors duration-200 cursor-pointer whitespace-nowrap ${isActive
                  ? "text-[#1E1E4F] font-extrabold"
                  : "text-[#55557A] hover:text-[#1E1E4F] font-semibold"
                }`}
            >
              <Icon
                className={`h-3.5 w-3.5 transition-colors duration-200 ${isActive ? "text-[#272769]" : "text-[#55557A]"
                  }`}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <Link to="/invoices/new">
          <Button
            size="sm"
            className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5 shadow-xs"
          >
            <Plus className="h-3.5 w-3.5 text-[#E0A95C]" />
            <span>Generate Invoice</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
