"use client";

import { useState } from "react";
import s from "./accuracy.module.css";

const SHOWN = 3;

// Phần duy nhất cần trạng thái ở máy khách; còn lại của trang chạy ở máy chủ (report dùng node:fs).
export function LimitsList({ limits, showMore, showLess }: { limits: string[]; showMore: string; showLess: string }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className={s.limits} id="limits">
        {limits.map((x, i) => (
          <li key={x} hidden={!all && i >= SHOWN}>
            {x}
          </li>
        ))}
      </ul>
      {limits.length > SHOWN && (
        <button type="button" className={`btn ${s.toggle}`} aria-expanded={all} aria-controls="limits" onClick={() => setAll(!all)}>
          {all ? showLess : showMore}
        </button>
      )}
    </>
  );
}
