"use client";

import { useEffect, useLayoutEffect } from "react";

// A layout effect in the browser, so overlay setup lands before paint; a plain
// effect on the server, where React 18 warns about useLayoutEffect. Internal.
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
