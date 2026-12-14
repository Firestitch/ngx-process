import { Browser } from '../enums/browser';


/**
 * The order matters: Edge also calls itself Chrome, and both also call
 * themselves Safari. Any other browser built on Chrome counts as Chrome, whose
 * site settings it shares.
 */
export function currentBrowser(): Browser {
  const userAgent = navigator.userAgent;

  if (/Edg\//.test(userAgent)) {
    return Browser.Edge;
  }

  if (/Firefox\//.test(userAgent)) {
    return Browser.Firefox;
  }

  if (/Safari\//.test(userAgent) && !/Chrom(e|ium)\//.test(userAgent)) {
    return Browser.Safari;
  }

  return Browser.Chrome;
}
