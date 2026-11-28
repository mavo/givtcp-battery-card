import {HomeAssistant} from 'custom-card-helpers';

type TranslationKey =
  | 'charging'
  | 'discharging'
  | 'idle'
  | 'capacity'
  | 'usable_capacity'
  | 'available'
  | 'until_reserve'
  | 'until_full'
  | 'no_load'
  | 'reserve'
  | 'of_max'
  | 'charged_today'
  | 'discharged_today'
  | 'min_soc'
  | 'dod_actual_capacity'
  | 'sensors_not_found';

const TRANSLATIONS: Record<string, Record<TranslationKey, string>> = {
  en: {
    charging: 'Charging',
    discharging: 'Discharging',
    idle: 'Idle',
    capacity: '{value} capacity',
    usable_capacity: '{value} usable',
    available: '{value} available',
    until_reserve: 'to {value}',
    until_full: 'full',
    no_load: 'no load',
    reserve: 'Reserve {value}',
    of_max: '{value} of max. {max}',
    charged_today: 'charged today',
    discharged_today: 'discharged today',
    min_soc: 'Min. SoC',
    dod_actual_capacity: 'DoD {dod} · actual {value}',
    sensors_not_found:
      'GivTCP Battery Card could not find the following required entities. Please check your entity configuration and make sure they are enabled.',
  },
  de: {
    charging: 'Laden',
    discharging: 'Entladen',
    idle: 'Standby',
    capacity: '{value} Kapazität',
    usable_capacity: '{value} nutzbar',
    available: '{value} verfügbar',
    until_reserve: 'bis {value}',
    until_full: 'voll',
    no_load: 'keine Last',
    reserve: 'Reserve {value}',
    of_max: '{value} von max. {max}',
    charged_today: 'heute geladen',
    discharged_today: 'heute entladen',
    min_soc: 'Min-SoC',
    dod_actual_capacity: 'DoD {dod} · tatsächlich {value}',
    sensors_not_found:
      'GivTCP Battery Card konnte die folgenden benötigten Entitäten nicht finden. Bitte prüfe die Konfiguration und ob die Entitäten aktiviert sind.',
  },
};

export class Localizer {
  readonly language: string;
  private readonly strings: Record<TranslationKey, string>;
  private readonly numberFormats = new Map<number, Intl.NumberFormat>();

  constructor(hass: HomeAssistant | undefined, languageOverride?: string) {
    const anyHass = hass as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    const lang: string = (languageOverride && languageOverride !== '')
      ? languageOverride
      : (anyHass?.locale?.language || anyHass?.language || 'en');
    this.language = lang;
    const base = lang.split('-')[0].toLowerCase();
    this.strings = TRANSLATIONS[base] || TRANSLATIONS.en;
  }

  t(key: TranslationKey, vars: Record<string, string> = {}): string {
    let s = this.strings[key] || TRANSLATIONS.en[key] || key;
    for (const [k, v] of Object.entries(vars)) {
      s = s.replace(`{${k}}`, v);
    }
    return s;
  }

  number(value: number, maxDp = 1): string {
    let nf = this.numberFormats.get(maxDp);
    if (!nf) {
      try {
        nf = new Intl.NumberFormat(this.language, {maximumFractionDigits: maxDp});
      } catch (e) {
        nf = new Intl.NumberFormat('en', {maximumFractionDigits: maxDp});
      }
      this.numberFormats.set(maxDp, nf);
    }
    return nf.format(value);
  }

  percent(value: number, maxDp = 0): string {
    // non-breaking space between value and unit, as in HA
    return `${this.number(value, maxDp)}\u00a0%`;
  }

  /** value in W or Wh, returns e.g. "404 W", "2,3 kW", "12,8 kWh" */
  energy(valueBase: number, isPower: boolean, dp: number, forceKilo = false): string {
    const unit = isPower ? 'W' : 'Wh';
    if (forceKilo || Math.abs(valueBase) >= 1000) {
      return `${this.number(valueBase / 1000, dp)}\u00a0k${unit}`;
    }
    return `${this.number(Math.round(valueBase), 0)}\u00a0${unit}`;
  }

  /** seconds → "3 h 48 min" / "2 d 4 h" / "12 min" */
  duration(secs: number): string {
    const totalMin = Math.max(0, Math.round(secs / 60));
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (d > 0) {
      return `${d}\u00a0d ${h}\u00a0h`;
    }
    if (h > 0) {
      return `${h}\u00a0h ${m}\u00a0min`;
    }
    return `${m}\u00a0min`;
  }

  /** unix seconds → "01:51" (or "26.11. 23:23" if not today) */
  clock(unixSecs: number): string {
    const date = new Date(unixSecs * 1000);
    const now = new Date();
    const fmt = (opts: Intl.DateTimeFormatOptions): string => {
      try {
        return date.toLocaleString(this.language, opts);
      } catch (e) {
        return date.toLocaleString('en-GB', opts);
      }
    };
    const time = fmt({hour: '2-digit', minute: '2-digit', hour12: false});
    if (date.toDateString() === now.toDateString()) {
      return time;
    }
    return `${fmt({day: 'numeric', month: 'numeric'})} ${time}`;
  }
}
