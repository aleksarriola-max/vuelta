import { useState } from "react";
import { renderSVG } from "uqr";
import type { Strings } from "./i18n";

/** Puts the patient's side in the visitor's own hand. The code is drawn here; no service sees the link. */
export function PhoneCode({ token, t }: { token: string; t: Strings }) {
  const [open, setOpen] = useState(false);
  const link = `${location.origin}${location.pathname}#/p/${token}`;
  return (
    <>
      <button className="ghost small own-phone" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t.ownPhoneClose : t.ownPhone}
      </button>
      {open && (
        <div className="phone-code">
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            aria-label={t.ownPhone}
            dangerouslySetInnerHTML={{
              __html: renderSVG(link, { border: 2, blackColor: "#12201d", whiteColor: "#fff" }),
            }}
          />
          <p>{t.ownPhoneBody}</p>
        </div>
      )}
    </>
  );
}
