"use client";

import { Suspense, useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { META_PIXEL_ID, PIXEL_PRIVATE_PATH, trackPageView, trackViewContent } from "@/lib/fbq";

// Meta's base code, with these changes: the pixel's own page-change tracking (pushState) and
// automatic events are off, so only the events below are sent; a PageView per in-store page
// is allowed (the pixel otherwise drops every PageView after the first one in a page load);
// and the first PageView is skipped on private pages (see PIXEL_PRIVATE_PATH).
const BASE_CODE = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;
n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq.disablePushState=true;
fbq.allowDuplicatePageViews=true;
fbq('set','autoConfig',false,'${META_PIXEL_ID}');
fbq('init','${META_PIXEL_ID}');
if(!new RegExp(${JSON.stringify(PIXEL_PRIVATE_PATH.source)}).test(location.pathname))fbq('track','PageView');`;

/** PageView on client-side navigations. The first page's PageView comes from the base code. */
function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const last = useRef<string | null>(null);

  useEffect(() => {
    const url = search ? `${pathname}?${search}` : pathname;
    const first = last.current === null;
    if (last.current === url) return;
    last.current = url;
    if (!first) trackPageView();
  }, [pathname, search]);

  return null;
}

/** Loads the Meta Pixel once for the whole store (in the store's root layout). */
export function MetaPixel() {
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {BASE_CODE}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
        />
      </noscript>
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
    </>
  );
}

/** ViewContent when a product page opens. */
export function MetaViewContent({ modelCode, price }: { modelCode: string; price: number }) {
  useEffect(() => {
    trackViewContent({ modelCode, price });
  }, [modelCode, price]);
  return null;
}
