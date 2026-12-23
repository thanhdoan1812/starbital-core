const nfMagnification = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

const nfSmall = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const nfInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatMagnification(mag: number): string {
  return `${nfMagnification.format(mag)}x`;
}

export function formatFocalRatio(ratio: number): string {
  return `f/${nfMagnification.format(ratio)}`;
}

export function formatMm(mm: number): string {
  return `${nfInt.format(mm)} mm`;
}

export function formatExitPupil(mm: number): string {
  return `${nfSmall.format(mm)} mm`;
}

export function formatFovDeg(deg: number): string {
  if (deg < 1) {
    // sub-degree fields are the norm at high magnification; show arc-minutes
    const arcmin = deg * 60;
    return `${nfSmall.format(arcmin)}′`;
  }
  return `${nfSmall.format(deg)}°`;
}
