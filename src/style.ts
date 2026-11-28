import {css} from "lit";

export const styleCss = css`
    :host {
        /* state colours follow the HA theme, can be overridden via card-mod or themes */
        --gtbc-charging-color: var(--green-color, #4caf50);
        --gtbc-discharging-color: var(--orange-color, #ff9800);
        --gtbc-idle-color: var(--secondary-text-color, #9e9e9e);
        --gtbc-surface-color: var(--secondary-background-color, rgba(127, 127, 127, 0.12));
        --gtbc-track-color: var(--divider-color, rgba(127, 127, 127, 0.25));

        display: block;
        height: 100%;
    }

    ha-card {
        height: 100%;
        box-sizing: border-box;
        overflow: hidden;
    }

    .content {
        height: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 16px 12px;
        color: var(--primary-text-color);
    }

    .preview {
        padding: 16px;
    }

    .clickable {
        cursor: pointer;
        border-radius: 8px;
        outline: none;
    }

    .clickable:focus-visible {
        box-shadow: 0 0 0 2px var(--primary-color);
    }

    ha-icon {
        --mdc-icon-size: 18px;
        display: inline-flex;
    }

    /* header */
    .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
    }

    .chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px 4px 8px;
        border-radius: 16px;
        font-size: 14px;
        font-weight: 500;
        color: var(--gtbc-state-color);
        background-color: color-mix(in srgb, var(--gtbc-state-color) 15%, transparent);
        white-space: nowrap;
    }

    .chip ha-icon {
        --mdc-icon-size: 16px;
        color: var(--gtbc-state-color);
    }

    .capacity {
        font-size: 13px;
        color: var(--secondary-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* main row */
    .main {
        display: flex;
        align-items: center;
        gap: 18px;
        padding: 0 4px;
    }

    .battery-graphic {
        display: block;
    }

    .battery-outline {
        fill: none;
        stroke: var(--secondary-text-color);
        stroke-width: 3;
        opacity: 0.7;
    }

    .battery-outline-fill {
        fill: var(--secondary-text-color);
        opacity: 0.7;
    }

    .battery-reserve-line {
        stroke: var(--primary-text-color);
        stroke-width: 1.5;
        stroke-dasharray: 3 3;
    }

    .main-values {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
    }

    .soc {
        font-size: 40px;
        line-height: 1.1;
        font-weight: 400;
    }

    .soc-energy {
        font-size: 15px;
        color: var(--secondary-text-color);
        margin-top: 2px;
    }

    .power {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 17px;
        margin-top: 4px;
        color: var(--gtbc-state-color);
    }

    .power ha-icon {
        --mdc-icon-size: 16px;
        color: var(--gtbc-state-color);
    }

    .eta {
        text-align: right;
        flex-shrink: 0;
    }

    .eta-value {
        font-size: 22px;
        line-height: 1.2;
    }

    .eta-value.muted {
        color: var(--secondary-text-color);
    }

    .eta-info {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 4px;
        font-size: 13px;
        color: var(--secondary-text-color);
        margin-top: 2px;
        white-space: nowrap;
    }

    .eta-info ha-icon {
        --mdc-icon-size: 15px;
        color: var(--secondary-text-color);
    }

    /* SoC bar */
    .soc-bar {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .soc-bar-track {
        position: relative;
        height: 8px;
        border-radius: 4px;
        background-color: var(--gtbc-track-color);
        overflow: visible;
    }

    .soc-bar-reserve {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        border-radius: 4px 0 0 4px;
        background: repeating-linear-gradient(
            45deg,
            rgba(127, 127, 127, 0.35) 0 3px,
            transparent 3px 6px
        );
    }

    .soc-bar-fill {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        border-radius: 4px;
        transition: width 0.4s ease;
    }

    .soc-bar-marker {
        position: absolute;
        top: -2px;
        bottom: -2px;
        width: 2px;
        margin-left: -1px;
        background-color: var(--primary-text-color);
        border-radius: 1px;
    }

    .soc-bar-labels {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        font-size: 12px;
        color: var(--secondary-text-color);
        white-space: nowrap;
    }

    /* pills */
    .pills {
        display: flex;
        gap: 8px;
    }

    .pill {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 10px;
        background-color: var(--gtbc-surface-color);
    }

    .pill ha-icon {
        --mdc-icon-size: 16px;
        flex-shrink: 0;
    }

    .pill-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }

    .pill-value {
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
    }

    .pill-label {
        font-size: 11px;
        color: var(--secondary-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .version {
        font-size: 11px;
        color: var(--secondary-text-color);
        text-align: center;
    }
`;
