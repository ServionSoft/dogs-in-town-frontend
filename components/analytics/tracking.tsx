import Script from "next/script"

export function TrackingScripts() {
  const ga4 = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
  const ads = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
  const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID
  const gtagId = ga4 || ads

  return (
    <>
      {gtagId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gtagId}`} strategy="afterInteractive" />
          <Script id="dit-gtag" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            ${ga4 ? `gtag('config', '${ga4}');` : ""}
            ${ads ? `gtag('config', '${ads}');` : ""}
          `}</Script>
        </>
      ) : null}
      {pixel ? (
        <Script id="dit-meta-pixel" strategy="afterInteractive">{`
          !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
          n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${pixel}');
          fbq('track', 'PageView');
        `}</Script>
      ) : null}
    </>
  )
}
