/* eslint-disable @typescript-eslint/no-explicit-any */
import {fireEvent, HomeAssistant, LovelaceCard, LovelaceCardConfig, LovelaceCardEditor} from 'custom-card-helpers';
import {CSSResultGroup, html, LitElement, PropertyValues, svg, TemplateResult} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {HassEntity} from 'home-assistant-js-websocket';

import {
  CALCULATE_RESERVE_FROM_DOD,
  CUSTOM_DOD,
  DISPLAY_ABS_POWER,
  DISPLAY_BATTERY_RATES,
  DISPLAY_CUSTOM_DOD_STATS,
  DISPLAY_DP,
  DISPLAY_ENERGY_TODAY,
  DISPLAY_TYPE,
  DISPLAY_TYPE_OPTIONS,
  DISPLAY_UNITS,
  ICON_STATUS_CHARGING,
  ICON_STATUS_DISCHARGING,
  ICON_STATUS_IDLE,
  SENSORS_USED,
  SOC_COLOUR_INPUT,
  SOC_COLOUR_INPUT_TYPES,
  SOC_THRESH_HIGH,
  SOC_THRESH_HIGH_COLOUR,
  SOC_THRESH_LOW,
  SOC_THRESH_LOW_COLOUR,
  SOC_THRESH_MED,
  SOC_THRESH_MED_COLOUR,
  SOC_THRESH_V_HIGH,
  SOC_THRESH_V_HIGH_COLOUR,
  SOC_THRESH_V_LOW_COLOUR,
  TRICKLE_CHARGE_FILTER_THRESHOLD,
  USE_CUSTOM_DOD,
} from "./constants";

import './editor';
import {styleCss} from './style';

import {version} from '../package.json';
import {ConfigUtils} from "./config-utils";
import {Localizer} from "./localize";
import {
  GivSensorPrefixSuffix,
  GivTcpBatteryStats,
  GivTcpCheckEntityResult,
  GivTcpStats
} from "./types";

// This puts your card into the UI card picker dialog
(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: 'givtcp-battery-card',
  name: 'GivTCP Battery Card',
  description: 'A card to display GivTCP battery info',
});

/* eslint no-console: 0 */
console.info(
  `%c GIVTCP-BATTERY-CARD %c v${version} `,
  'color: green; font-weight: bold; background: black',
  'color: black; font-weight: bold; background: green',
);

@customElement('givtcp-battery-card')
export class GivTCPBatteryCard extends LitElement implements LovelaceCard {
  public static async getConfigElement(): Promise<LovelaceCardEditor> {
    return document.createElement('givtcp-battery-card-editor') as LovelaceCardEditor;
  }

  public static getStubConfig(): Record<string, unknown> {
    return {};
  }

  // Properities that should cause your element to re-render here
  // https://lit.dev/docs/components/properties/
  @property() hass!: HomeAssistant;

  @state() private config!: LovelaceCardConfig;

  private calculatedStates!: GivTcpBatteryStats;

  /**
   * Opens the HA more-info dialog for the given entity. Uses the same entity IDs the card
   * reads its values from, so custom sensors (use_custom_sensors) are respected.
   */
  private _moreInfo(e: Event, entityId: string | undefined): void {
    if (!entityId) {
      return;
    }
    e.stopPropagation();
    fireEvent(this, 'hass-more-info', { entityId: entityId });
  }

  private _moreInfoKeydown(e: KeyboardEvent, entityId: string | undefined): void {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this._moreInfo(e, entityId);
    }
  }

  private _entityFor(sensor: string): string {
    return this._getEntityIdOrCustomEntityId(sensor);
  }

  private _reserveMoreInfoEntity(): string {
    const override = this.config.more_info_reserve_entity;
    return (override !== undefined && override !== '') ? override : this._entityFor('battery_power_reserve');
  }

  // Sections view (HA 2024.11+) sizing hints
  public getGridOptions(): Record<string, number> {
    return { columns: 12, rows: 5, min_columns: 6, min_rows: 4 };
  }

  // https://lit.dev/docs/components/properties/#accessors-custom
  public setConfig(config: LovelaceCardConfig): void {
    // Check for required fields and that they are of the proper format
    if (!config) {
      throw new Error("Invalid configuration");
    }
    if (!config.entity ) {
      throw new Error('You need to define an invertor entity');
    }

    this.config = {
      ...ConfigUtils.getDefaultConfig(),
      ...config,
    };
  }

  // https://lit.dev/docs/components/lifecycle/#reactive-update-cycle-performing
  protected shouldUpdate(changedProps: PropertyValues): boolean {
    if (!this.config) {
      return false;
    }

    return this.customHasConfigOrEntityChanged(this, changedProps);
  }

  private customHasConfigOrEntityChanged(element: any, changedProps: PropertyValues): boolean {
    if (changedProps.has('config')) {
      return true;
    }

    if (element.config?.entity) {
      const oldHass = changedProps.get('hass') as HomeAssistant | undefined;
      if (oldHass) {
        let hasChanges = false;
        for (const [sId, ] of Object.entries(SENSORS_USED)) {
          const eName = this._getEntityIdOrCustomEntityId(sId)
          if (
            oldHass.states[eName] !== element.hass?.states[eName]
          ) {
            hasChanges = true;
          }
        }
        return hasChanges;
      }
      return true;
    } else {
      return false;
    }
  }

  getCardSize(): number {
    return this.clientHeight > 0 ? Math.ceil(this.clientHeight / 50) : 3;
  }

  getDp(): number {
    let dp = parseInt((this.config.display_dp !== undefined) ? this.config.display_dp : DISPLAY_DP, 10);
    if(dp > 3) {
      dp = 3;
    }

    if(dp < 1) {
      dp = 1;
    }
    return dp;
  }

  getPercentageStats(entity: HassEntity): GivTcpStats {
    const s = entity.state
    const uom = entity.attributes?.unit_of_measurement;
    return {
      source: entity.entity_id,
      rawState: s,
      uom: uom,
      value: parseInt(s, 10),
      kValue: 0,
      display: parseInt(s, 10),
      displayStr: `${parseInt(s, 10)}%`,
      displayUnit: "%",
    }
  }

  getStandardisedUom(uom: string | undefined): string {

    if(!uom) {
      return "";
    }

    switch(uom.toLowerCase()) {
      case "w":
        return DISPLAY_UNITS.W;
      case "wh":
        return DISPLAY_UNITS.WH;
      case "kw":
        return DISPLAY_UNITS.KW;
      case "kwh":
        return DISPLAY_UNITS.KWH;
      default:
        return uom;
    }
  }

  isWorWh(uom: string): boolean {
    return (uom === DISPLAY_UNITS.W || uom === DISPLAY_UNITS.WH);
  }

  isPowerUom(uom: string): boolean {
    return (uom === DISPLAY_UNITS.W || uom === DISPLAY_UNITS.KW);
  }

  getGivTcpStats(entityOrValue: HassEntity | string, uomRaw: string | undefined): GivTcpStats {

    let state = ""
    let source = ""
    if(typeof entityOrValue === "string") {
      state = entityOrValue
      source = "calculated"
    } else {
      state = entityOrValue.state
      source = entityOrValue.entity_id
    }

    const displayType = (this.config.display_type !== undefined) ? this.config.display_type : DISPLAY_TYPE;
    const displayAbsPower = (this.config.display_abs_power !== undefined) ? this.config.display_abs_power : DISPLAY_ABS_POWER;
    const dp = this.getDp();

    const uom = this.getStandardisedUom(uomRaw);

    const rawAsNum = this.isWorWh(uom) ? parseInt(state, 10) : parseFloat(state);
    const value = this.isWorWh(uom) ? rawAsNum : rawAsNum * 1000;
    const kValue = this.isWorWh(uom) ? this.convertToKillo(rawAsNum, 3) : rawAsNum;
    const displayK = this.convertToKillo(value, dp);

    const displayUom = this.isPowerUom(uom) ? DISPLAY_UNITS.W : DISPLAY_UNITS.WH;
    const displayKUom = this.isPowerUom(uom) ? DISPLAY_UNITS.KW : DISPLAY_UNITS.KWH;

    let display = 0;
    let displayStr = "";
    let displayUnit = "";

    switch(displayType) {
      case DISPLAY_TYPE_OPTIONS.WH:
      default:
        display = (displayAbsPower) ? Math.abs(value) : value;
        displayStr = `${(displayAbsPower) ? Math.abs(value) : value} ${displayUom}`;
        displayUnit = displayUom;
        break;
      case DISPLAY_TYPE_OPTIONS.KWH:
        display = (displayAbsPower) ? Math.abs(displayK) : displayK;
        displayStr = `${(displayAbsPower) ? Math.abs(displayK) : displayK} ${displayKUom}`;
        displayUnit = displayKUom;
        break;
      case DISPLAY_TYPE_OPTIONS.DYNAMIC:
        display = (Math.abs(value) >= 1000) ? ((displayAbsPower) ? Math.abs(displayK) : displayK) : ((displayAbsPower) ? Math.abs(value) : value);
        displayStr = (Math.abs(value) >= 1000) ? `${(displayAbsPower) ? Math.abs(displayK) : displayK} ${displayKUom}` : `${(displayAbsPower) ? Math.abs(value) : value} ${displayUom}`;
        displayUnit = (Math.abs(value) >= 1000) ? displayKUom : displayUom;
        break;
    }

    return {
      source: source,
      rawState: state,
      uom: uom,
      value: value,
      kValue: kValue,
      display: display,
      displayStr: displayStr,
      displayUnit: displayUnit,
    }
  }

  postProcessBatteryPowerStates(states: GivTcpBatteryStats): GivTcpBatteryStats {

    const useTrickleFilter = (this.config.trickle_charge_filter !== undefined) ? this.config.trickle_charge_filter : false;
    const limit = (this.config.trickle_charge_filter_threshold !== undefined) ? this.config.trickle_charge_filter_threshold : TRICKLE_CHARGE_FILTER_THRESHOLD;

    // if the user has enabled trickle filter, and current battery power is < the limit, set
    // values to zero. However, retain the raw state value for reference/debugging
    if(useTrickleFilter === true && Math.abs(states.batteryPower.value) < limit) {
      states.batteryPower.value = 0
      states.batteryPower.kValue = 0
      states.batteryPower.display = 0
      states.batteryPower.displayStr = `0${states.batteryPower.displayUnit}`

      states.chargePower.value = 0
      states.chargePower.kValue = 0
      states.chargePower.display = 0
      states.chargePower.displayStr = `0${states.chargePower.displayUnit}`

      states.dischargePower.value = 0
      states.dischargePower.kValue = 0
      states.dischargePower.display = 0
      states.dischargePower.displayStr = `0${states.dischargePower.displayUnit}`

      states.batteryUsageRatePercent.value = 0
      states.batteryUsageRatePercent.kValue = 0
      states.batteryUsageRatePercent.display = 0
      states.batteryUsageRatePercent.displayStr = `0${states.batteryUsageRatePercent.displayUnit}`
    }

    return states
  }

  calculateStats(): void {
    const useCustomDod = (this.config.use_custom_dod !== undefined) ? this.config.use_custom_dod : USE_CUSTOM_DOD;
    const customDod = (this.config.custom_dod !== undefined) ? this.config.custom_dod : CUSTOM_DOD;
    const reserveFromDod = (this.config.calculate_reserve_from_dod !== undefined) ? this.config.calculate_reserve_from_dod : CALCULATE_RESERVE_FROM_DOD;

    const states = <GivTcpBatteryStats>{};

    states.socPercent = this.getPercentageStats(this._getSocEntity);
    states.batteryPowerReservePercent = this.getPercentageStats(this._getBatteryPowerReserve);
    states.batteryPower = this.getGivTcpStats(this._getBatteryPowerEntity, this._getBatteryPowerEntity.attributes?.unit_of_measurement);
    states.dischargePower = this.getGivTcpStats(this._getDischargePowerEntity, this._getDischargePowerEntity.attributes?.unit_of_measurement);
    states.chargePower = this.getGivTcpStats(this._getChargePowerEntity, this._getChargePowerEntity.attributes?.unit_of_measurement);
    states.chargeRate = this.getGivTcpStats(this._getBatteryChargeRate, this._getBatteryChargeRate.attributes?.unit_of_measurement);
    states.dischargeRate = this.getGivTcpStats(this._getBatteryDischargeRate, this._getBatteryDischargeRate.attributes?.unit_of_measurement);

    states.batteryCapacity = this.getGivTcpStats(this._getBatteryCapacityKwhEntity, DISPLAY_UNITS.KWH);

    states.socEnergy = this.getGivTcpStats(this._getSocKwhEntity, this._getSocKwhEntity.attributes?.unit_of_measurement);

    states.chargeEnergyToday = this.getGivTcpStats(this._getChargeEnergyTodayEntity, this._getChargeEnergyTodayEntity.attributes?.unit_of_measurement);
    states.dischargeEnergyToday = this.getGivTcpStats(this._getDischargeEnergyTodayEntity, this._getDischargeEnergyTodayEntity.attributes?.unit_of_measurement);

    // post process DOD
    let dod = (useCustomDod) ? Math.abs(parseFloat(customDod)) / 100.0 : 1.0;
    if(dod > 1) {
      dod = 1.0
    }

    const soc = states.socPercent.value / 100.0;
    const usableWh = Math.round(states.batteryCapacity.value * dod);

    states.usableBatteryCapacity = this.getGivTcpStats(usableWh.toString(), DISPLAY_UNITS.WH);
    const socWh = Math.round(usableWh * soc);
    states.calculatedSocEnergy = this.getGivTcpStats(socWh.toString(), DISPLAY_UNITS.WH);

    let batteryPowerReserveEnergyWh = Math.round(states.batteryCapacity.value * (states.batteryPowerReservePercent.value / 100))

    if(reserveFromDod) {
      batteryPowerReserveEnergyWh = Math.round(usableWh * (states.batteryPowerReservePercent.value / 100))
    }

    states.batteryPowerReserveEnergy = this.getGivTcpStats(batteryPowerReserveEnergyWh.toString(), DISPLAY_UNITS.WH);

    // Usage charge/discharge as % of rates
    let percentage = 0;
    let dispPercentage = 0;
    let power = 0;
    let rate = 0;

    if (states.batteryPower.value > 0) {
      power = states.dischargePower.value
      rate = states.dischargeRate.value
    }

    if (states.batteryPower.value < 0) {
      power = states.chargePower.value
      rate = states.chargeRate.value
    }

    if(power > 0 && rate > 0) {
      percentage = (power / rate) * 100;
    }

    dispPercentage = this.roundPercentage(percentage, ((percentage < 0.1) ? 2 : 1));

    states.batteryUsageRatePercent = {
      source: "calculated",
      rawState: percentage.toString(),
      uom: "%",
      value: percentage,
      kValue: percentage,
      display: (dispPercentage > 100) ? 100 : dispPercentage,
      displayStr: `${(dispPercentage > 100) ? 100 : dispPercentage}%`,
      displayUnit: "%",
    }

    const debugEnabled = (this.config?.enable_debug_mode) ? this.config.enable_debug_mode : false;

    this.calculatedStates = this.postProcessBatteryPowerStates(states);

    if(debugEnabled === true) {
      // ToDo - comment out for release. Only uncomment for alpha/beta
      // console.log(this.calculatedStates)
    }
  }

  private _fmtEnergy(l: Localizer, valueBase: number, isPower: boolean): string {
    const displayType = (this.config.display_type !== undefined) ? this.config.display_type : DISPLAY_TYPE;
    const dp = this.getDp();
    const v = Math.abs(valueBase);
    switch (displayType) {
      case DISPLAY_TYPE_OPTIONS.WH:
        return `${l.number(Math.round(v), 0)}\u00a0${isPower ? 'W' : 'Wh'}`;
      case DISPLAY_TYPE_OPTIONS.KWH:
        return l.energy(v, isPower, dp, true);
      case DISPLAY_TYPE_OPTIONS.DYNAMIC:
      default:
        return l.energy(v, isPower, dp);
    }
  }

  private _statusColour(): string {
    switch (this._getBatteryStatus) {
      case 'charging':
        return 'var(--gtbc-charging-color)';
      case 'discharging':
        return 'var(--gtbc-discharging-color)';
      default:
        return 'var(--gtbc-idle-color)';
    }
  }

  renderHeader(l: Localizer): TemplateResult {
    const status = this._getBatteryStatus;
    const label = l.t(status === 'charging' ? 'charging' : status === 'discharging' ? 'discharging' : 'idle');
    const powerEntity = this._entityFor('battery_power');

    const useCustomDod = (this.config.use_custom_dod !== undefined) ? this.config.use_custom_dod : USE_CUSTOM_DOD;
    const customDod = (this.config.custom_dod !== undefined) ? this.config.custom_dod : CUSTOM_DOD;
    const displayCustomDod = (this.config.display_custom_dod_stats !== undefined) ? this.config.display_custom_dod_stats : DISPLAY_CUSTOM_DOD_STATS;

    const usable = this._fmtEnergy(l, this.calculatedStates.usableBatteryCapacity.value, false);
    let capacityText = l.t('capacity', {value: usable});
    let capacityTitle = '';
    if (useCustomDod && displayCustomDod) {
      capacityText = l.t('usable_capacity', {value: usable});
      capacityTitle = l.t('dod_actual_capacity', {
        dod: l.percent(parseFloat(customDod)),
        value: this._fmtEnergy(l, this.calculatedStates.batteryCapacity.value, false),
      });
    }
    const capacityEntity = this._entityFor('battery_capacity_kwh');

    return html`
      <div class="header">
        <span
          class="chip clickable"
          role="button"
          tabindex="0"
          style="--gtbc-state-color: ${this._statusColour()}"
          @click=${(e: Event) => this._moreInfo(e, powerEntity)}
          @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, powerEntity)}
        >
          <ha-icon icon="${this.getBatteryStatusIcon()}"></ha-icon>
          <span>${label}</span>
        </span>
        <span
          class="capacity clickable"
          role="button"
          tabindex="0"
          title="${capacityTitle}"
          @click=${(e: Event) => this._moreInfo(e, capacityEntity)}
          @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, capacityEntity)}
        >${capacityText}</span>
      </div>
    `;
  }

  renderBatteryGraphic(fill: string): TemplateResult {
    const soc = Math.max(0, Math.min(100, this.calculatedStates.socPercent.value || 0));
    const reserve = Math.max(0, Math.min(100, this.calculatedStates.batteryPowerReservePercent.value || 0));
    const w = 46;
    const h = 78;
    const inner = h - 10;
    const fillH = inner * soc / 100;
    const reserveY = 12 + inner - inner * reserve / 100;
    return html`
      <svg class="battery-graphic" width="${w}" height="${h + 8}" viewBox="0 0 ${w} ${h + 8}" aria-hidden="true">
        ${svg`
          <rect x="${w / 2 - 8}" y="0" width="16" height="7" rx="2" class="battery-outline-fill"></rect>
          <rect x="2" y="7" width="${w - 4}" height="${h}" rx="8" class="battery-outline"></rect>
          <rect x="7" y="${12 + inner - fillH}" width="${w - 14}" height="${fillH}" rx="4" style="fill: ${fill}"></rect>
          ${reserve > 0 ? svg`<line x1="7" x2="${w - 7}" y1="${reserveY}" y2="${reserveY}" class="battery-reserve-line"></line>` : ''}
        `}
      </svg>
    `;
  }

  renderMain(l: Localizer, fill: string): TemplateResult {
    const status = this._getBatteryStatus;
    const socEntity = this._entityFor('soc');
    const socKwhEntity = this._entityFor('soc_kwh');
    const powerEntity = this._entityFor('battery_power');
    const power = this.calculatedStates.batteryPower.value;

    let eta = html`
      <div class="eta-value muted">–</div>
      <div class="eta-info">${l.t('no_load')}</div>`;

    if (status === 'discharging' || status === 'charging') {
      const secs = (status === 'discharging') ? this._getEstimatedTimeLeft : this._getEstimatedChargeTime;
      const at = (status === 'discharging') ? this._getEstimatedTimeAtReserve : this._getEstimatedTimeAtFull;
      const target = (status === 'discharging')
        ? l.t('until_reserve', {value: l.percent(this.calculatedStates.batteryPowerReservePercent.value)})
        : l.t('until_full');
      if (secs > 0) {
        eta = html`
          <div class="eta-value">${l.clock(at)}</div>
          <div class="eta-info">
            <ha-icon icon="mdi:clock-outline"></ha-icon>
            <span>${target} · ${l.duration(secs)}</span>
          </div>`;
      } else {
        eta = html`
          <div class="eta-value muted">–</div>
          <div class="eta-info">${target}</div>`;
      }
    }

    return html`
      <div class="main">
        <div
          class="clickable"
          role="button"
          tabindex="0"
          @click=${(e: Event) => this._moreInfo(e, socEntity)}
          @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, socEntity)}
        >${this.renderBatteryGraphic(fill)}</div>
        <div class="main-values">
          <div
            class="soc clickable"
            role="button"
            tabindex="0"
            @click=${(e: Event) => this._moreInfo(e, socEntity)}
            @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, socEntity)}
          >${l.percent(this.calculatedStates.socPercent.value)}</div>
          <div
            class="soc-energy clickable"
            role="button"
            tabindex="0"
            @click=${(e: Event) => this._moreInfo(e, socKwhEntity)}
            @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, socKwhEntity)}
          >${l.t('available', {value: this._fmtEnergy(l, this.calculatedStates.calculatedSocEnergy.value, false)})}</div>
          <div
            class="power clickable"
            role="button"
            tabindex="0"
            style="--gtbc-state-color: ${this._statusColour()}"
            @click=${(e: Event) => this._moreInfo(e, powerEntity)}
            @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, powerEntity)}
          >
            <ha-icon icon="mdi:flash"></ha-icon>
            <span>${this._fmtEnergy(l, power, true)}</span>
          </div>
        </div>
        <div class="eta">${eta}</div>
      </div>
    `;
  }

  renderSocBar(l: Localizer, fill: string): TemplateResult {
    const displayBatteryRates = (this.config.display_battery_rates !== undefined) ? this.config.display_battery_rates : DISPLAY_BATTERY_RATES;
    const soc = Math.max(0, Math.min(100, this.calculatedStates.socPercent.value || 0));
    const reserve = Math.max(0, Math.min(100, this.calculatedStates.batteryPowerReservePercent.value || 0));
    const socEntity = this._entityFor('soc');

    const status = this._getBatteryStatus;
    const rate = (status === 'charging') ? this.calculatedStates.chargeRate.value : this.calculatedStates.dischargeRate.value;
    const usage = this.calculatedStates.batteryUsageRatePercent.display;

    return html`
      <div
        class="soc-bar clickable"
        role="button"
        tabindex="0"
        @click=${(e: Event) => this._moreInfo(e, socEntity)}
        @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, socEntity)}
      >
        <div class="soc-bar-track">
          <div class="soc-bar-reserve" style="width: ${reserve}%"></div>
          <div class="soc-bar-fill" style="width: ${soc}%; background-color: ${fill}"></div>
          ${reserve > 0 ? html`<div class="soc-bar-marker" style="left: ${reserve}%"></div>` : ''}
        </div>
        <div class="soc-bar-labels">
          <span>${l.t('reserve', {value: l.percent(reserve)})}</span>
          ${displayBatteryRates ? html`<span>${l.t('of_max', {
            value: l.percent(usage, usage < 10 ? 1 : 0),
            max: this._fmtEnergy(l, rate, true),
          })}</span>` : ''}
        </div>
      </div>
    `;
  }

  renderPill(icon: string, colour: string, value: string, label: string, entityId: string): TemplateResult {
    return html`
      <div
        class="pill clickable"
        role="button"
        tabindex="0"
        @click=${(e: Event) => this._moreInfo(e, entityId)}
        @keydown=${(e: KeyboardEvent) => this._moreInfoKeydown(e, entityId)}
      >
        <ha-icon icon="${icon}" style="color: ${colour}"></ha-icon>
        <div class="pill-text">
          <span class="pill-value">${value}</span>
          <span class="pill-label">${label}</span>
        </div>
      </div>
    `;
  }

  renderPills(l: Localizer): TemplateResult {
    const displayEnergyToday = (this.config.display_energy_today !== undefined) ? this.config.display_energy_today : DISPLAY_ENERGY_TODAY;
    const pills: TemplateResult[] = [];
    if (displayEnergyToday) {
      pills.push(this.renderPill(
        'mdi:arrow-up-bold', 'var(--gtbc-charging-color)',
        this._fmtEnergy(l, this.calculatedStates.chargeEnergyToday.value, false),
        l.t('charged_today'), this._entityFor('battery_charge_energy_today_kwh'),
      ));
      pills.push(this.renderPill(
        'mdi:arrow-down-bold', 'var(--gtbc-discharging-color)',
        this._fmtEnergy(l, this.calculatedStates.dischargeEnergyToday.value, false),
        l.t('discharged_today'), this._entityFor('battery_discharge_energy_today_kwh'),
      ));
    }
    pills.push(this.renderPill(
      'mdi:shield-half-full', 'var(--secondary-text-color)',
      l.percent(this.calculatedStates.batteryPowerReservePercent.value),
      l.t('min_soc'), this._reserveMoreInfoEntity(),
    ));
    return html`<div class="pills">${pills}</div>`;
  }

  getBatteryIcon(): string {
    const socInt = this.calculatedStates.socPercent.value;
    const prefix = '';

    if (socInt === 100) {
      return 'mdi:battery';
    }

    if(socInt < 10) {
      return `mdi:battery${prefix}-outline`;
    }

    const suffix = Math.floor(socInt / 10) * 10

    return `mdi:battery${prefix}-${suffix}`;
  }

  getBatteryStatusIcon(): string {

    const iconCharging = (this.config?.icon_status_charging) ? this.config.icon_status_charging : ICON_STATUS_CHARGING;
    const iconDisharging = (this.config?.icon_status_discharging) ? this.config.icon_status_discharging : ICON_STATUS_DISCHARGING;
    const iconIdle = (this.config?.icon_status_idle) ? this.config.icon_status_idle : ICON_STATUS_IDLE;

    switch (this._getBatteryStatus) {
      default:
        return '';
      case 'charging':
        return iconCharging;
      case 'discharging':
        return iconDisharging;
      case 'idle':
        return iconIdle;
    }
  }

  getBatteryColour(): string {
    const socInt = this.calculatedStates.socPercent.value;

    const socInputType = (this.config?.soc_colour_input) ? this.config.soc_colour_input : SOC_COLOUR_INPUT;

    const socVH = (this.config?.soc_threshold_very_high) ? this.config.soc_threshold_very_high : SOC_THRESH_V_HIGH;
    const socH = (this.config?.soc_threshold_high) ? this.config.soc_threshold_high : SOC_THRESH_HIGH;
    const socM = (this.config?.soc_threshold_medium) ? this.config.soc_threshold_medium : SOC_THRESH_MED;
    const socL = (this.config?.soc_threshold_low) ? this.config.soc_threshold_low : SOC_THRESH_LOW;

    const socVHCol = (this.config?.soc_threshold_very_high_colour) ? this.config.soc_threshold_very_high_colour : SOC_THRESH_V_HIGH_COLOUR;
    const socHCol = (this.config?.soc_threshold_high_colour) ? this.config.soc_threshold_high_colour : SOC_THRESH_HIGH_COLOUR;
    const socMCol = (this.config?.soc_threshold_medium_colour) ? this.config.soc_threshold_medium_colour : SOC_THRESH_MED_COLOUR;
    const socLCol = (this.config?.soc_threshold_low_colour) ? this.config.soc_threshold_low_colour : SOC_THRESH_LOW_COLOUR;
    const socVLCol = (this.config?.soc_threshold_very_low_colour) ? this.config.soc_threshold_very_low_colour : SOC_THRESH_V_LOW_COLOUR;

    if (socInt >= socVH) {
      return (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? socVHCol : `${socVHCol[0]}, ${socVHCol[1]}, ${socVHCol[2]}`;
    } else if (socInt >= socH) {
      return (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? socHCol : `${socHCol[0]}, ${socHCol[1]}, ${socHCol[2]}`;
    } else if (socInt >= socM) {
      return (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? socMCol : `${socMCol[0]}, ${socMCol[1]}, ${socMCol[2]}`;
    } else if (socInt >= socL) {
      return (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? socLCol : `${socLCol[0]}, ${socLCol[1]}, ${socLCol[2]}`;
    } else {
      return (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? socVLCol : `${socVLCol[0]}, ${socVLCol[1]}, ${socVLCol[2]}`;
    }
  }

  convertToKillo(num: number, dp: number): number {
    const mult = 10 ** dp;

    if(num !== 0) {
      const numK = num / 1000;
      return Math.round((numK + Number.EPSILON) * mult) / mult;
    }

    return 0;
  }

  roundPercentage(num: number, dp: number): number {
    const mult = 10 ** dp;

    if(num !== 0) {
      return Math.round((num + Number.EPSILON) * mult) / mult;
    }

    return 0;
  }

  renderSensorsNotFound(sensorsNotFound: string[]): TemplateResult[] {
    const notFoundList: TemplateResult[] = [];
    for(let i = 0; i < sensorsNotFound.length; i += 1) {
      notFoundList.push(
          html`<p style="text-align: left; padding-left: 10px;">${sensorsNotFound[i]}</p>`
      )
    }
    return notFoundList;
  }

  // https://lit.dev/docs/components/rendering/
  protected render(): TemplateResult | void {
    if (!this.config?.entity) {
      return html``;
    }

    const debugEnabled = (this.config?.enable_debug_mode) ? this.config.enable_debug_mode : false;

    // First check status of each required sensor. If any annot be found/return undefined, then
    // display the error to the user
    const checkEntityStatuses = this._checkSensorsAvailable()
    const sensorsNotFound: string[] = []
    for(let i = 0; i < checkEntityStatuses.length; i++) {
      if(!checkEntityStatuses[i].found) {
        sensorsNotFound.push(checkEntityStatuses[i].sensor)
      }
    }

    if(sensorsNotFound.length > 0) {
      return html`
        <ha-card>
          <div class="preview">
            <p>${new Localizer(this.hass, this.config.language).t('sensors_not_found')}</p>

              ${this.renderSensorsNotFound(sensorsNotFound)}
          </div>
        </ha-card>`;
    }

    this.calculateStats()

    const l = new Localizer(this.hass, this.config.language);
    const socInputType = (this.config?.soc_colour_input) ? this.config.soc_colour_input : SOC_COLOUR_INPUT;
    const batteryColour = this.getBatteryColour();
    const fill = (socInputType === SOC_COLOUR_INPUT_TYPES.THEME_VAR) ? `var(${batteryColour})` : `rgb(${batteryColour})`;

    return html`
      <ha-card>
        <div class="content">
          ${this.renderHeader(l)}
          ${this.renderMain(l, fill)}
          ${this.renderSocBar(l, fill)}
          ${this.renderPills(l)}
          ${debugEnabled === true ? html`<span class="version">v${version}</span>` : ''}
        </div>
      </ha-card>
    `;
  }

  private get _getSensorPrefix(): GivSensorPrefixSuffix | undefined {
    const name = { prefix: '', suffix: '' };
    const prefixMatch = /sensor\.([\w]+)_invertor_serial_number/g.exec(this.config.entity);
    if (prefixMatch) {
      name.prefix = prefixMatch[1];
    }

    const suffixMatch = /sensor\.[\w]+_invertor_serial_number_(\d+)/g.exec(this.config.entity);
    if (suffixMatch) {
      name.suffix = '_' + suffixMatch[1];
    }

    return name.suffix === '' && name.prefix === '' ? undefined : name;
  }

  private _generateEntityName(entType: string, entName: string): string {
    return `${entType}.${this._getSensorPrefix?.prefix}${entName}${this._getSensorPrefix?.suffix}`
  }

  private _getEntityIdOrCustomEntityId(sensor: string): string {
    const useCustomEntityId = (this.config.use_custom_sensors !== undefined) ? this.config.use_custom_sensors : false;
    const customId = `custom_${sensor}`;
    const customEntityId = (this.config[customId] !== undefined && this.config[customId] !== "") ? this.config[customId] : undefined
    const autoSensor = (SENSORS_USED as any)[sensor]
    return (useCustomEntityId && customEntityId !== undefined) ? customEntityId : this._generateEntityName(autoSensor.type, autoSensor.name)
  }

  private get _getSocEntity(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('soc')]
  }

  private get _getBatteryPowerEntity(): HassEntity {
    // can be W or kW
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_power')]
  }

  private get _getSocKwhEntity(): HassEntity {
    // can be Wh or kWh
    return this.hass.states[this._getEntityIdOrCustomEntityId('soc_kwh')]
  }

  private get _getDischargePowerEntity(): HassEntity {
    // can be W or kW
    return this.hass.states[this._getEntityIdOrCustomEntityId('discharge_power')]
  }

  private get _getChargePowerEntity(): HassEntity {
    // can be W or kW
    return this.hass.states[this._getEntityIdOrCustomEntityId('charge_power')]
  }

  private get _getBatteryCapacityKwhEntity(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_capacity_kwh')]
  }

  private get _getBatteryPowerReserve(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_power_reserve')]
  }

  private get _getBatteryChargeRate(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_charge_rate')]
  }

  private get _getBatteryDischargeRate(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_discharge_rate')]
  }

  private get _getChargeEnergyTodayEntity(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_charge_energy_today_kwh')]
  }

  private get _getDischargeEnergyTodayEntity(): HassEntity {
    return this.hass.states[this._getEntityIdOrCustomEntityId('battery_discharge_energy_today_kwh')]
  }

  private _checkSensorAlive(sId: string): GivTcpCheckEntityResult {
    const sensor = this._getEntityIdOrCustomEntityId(sId)
    const r: GivTcpCheckEntityResult = {
      sensor: sensor,
      found: false
    }
    try {
      const s = this.hass.states[sensor]
      r.found = s !== undefined;
    } catch(e) {
      r.found = false
    }

    return r
  }

  private _checkSensorsAvailable(): GivTcpCheckEntityResult[] {
    const results: GivTcpCheckEntityResult[] = []

    for (const [sId, ] of Object.entries(SENSORS_USED)) {
      const r = this._checkSensorAlive(sId)
      results.push(r)
    }

    return results
  }

  private get _getBatteryStatus(): string {

    const power = this.calculatedStates.batteryPower.value;

    let status = '';
    if (power > 0) {
      status = 'discharging';
    } else if (power < 0) {
      status = 'charging';
    } else {
      status = 'idle';
    }

    return status;
  }

  private get _getEstimatedTimeLeft(): number {
    let timeSecs = 0;
    const socWatts = this.calculatedStates.calculatedSocEnergy.value;
    const capacity = this.calculatedStates.usableBatteryCapacity.value;
    const reserve = this.calculatedStates.batteryPowerReservePercent.value / 100;
    const dischargePower = this.calculatedStates.dischargePower.value;

    const reserveWatts = capacity * reserve;
    const socWattsLessReserve = socWatts - reserveWatts;

    if (socWattsLessReserve > 0 && dischargePower > 0) {
      const diffP = socWattsLessReserve / dischargePower;
      timeSecs = Math.floor(diffP * 3600);
    }

    return timeSecs;
  }

  private get _getEstimatedChargeTime(): number {
    let timeSecs = 0;
    const chargePower = this.calculatedStates.chargePower.value;
    const socWatts = this.calculatedStates.calculatedSocEnergy.value;
    const capacityWatts = this.calculatedStates.usableBatteryCapacity.value;

    if (chargePower > 0) {
      const socDiff = capacityWatts - socWatts;
      const diffP = socDiff / chargePower;
      timeSecs = Math.floor(diffP * 3600);
    }

    return timeSecs;
  }

  private get _getEstimatedTimeAtReserve(): number {
    const timeNow = Math.round(Date.now() / 1000);
    return timeNow + this._getEstimatedTimeLeft
  }

  private get _getEstimatedTimeAtFull(): number {
    const timeNow = Math.round(Date.now() / 1000);
    return timeNow + this._getEstimatedChargeTime
  }

  // https://lit.dev/docs/components/styles/
  static get styles(): CSSResultGroup {
    return styleCss;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    'givtcp-battery-card': GivTCPBatteryCard;
  }
}
