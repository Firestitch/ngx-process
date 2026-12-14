import { OperatingSystem } from '../enums/operating-system';


export function currentOperatingSystem(): OperatingSystem {
  const userAgent = navigator.userAgent;

  if (/Windows NT/.test(userAgent)) {
    return OperatingSystem.Windows;
  }

  if (/Macintosh/.test(userAgent)) {
    return OperatingSystem.Mac;
  }

  return OperatingSystem.Other;
}
