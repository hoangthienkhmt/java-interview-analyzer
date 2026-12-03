"use client";

import { useEffect, useState } from "react";
import { readStoredLicense } from "@/lib/license";

export function useLicense() {
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    setIsPro(readStoredLicense());
  }, []);

  return { isPro, setIsPro };
}
