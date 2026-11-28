![GitHub release (latest by date)](https://img.shields.io/github/v/release/mavo/givtcp-battery-card?include_prereleases&style=flat-square)
![Build](https://github.com/mavo/givtcp-battery-card/actions/workflows/build.yml/badge.svg)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)

# GivTCP Battery Card (fork by [@mavo](https://github.com/mavo))

> This is a fork of the [GivTCP Battery Card](https://github.com/Codegnosis/givtcp-battery-card) by
> [@Codegnosis](https://github.com/Codegnosis). All credit for the original card goes to the original author.
> The changes of this fork are offered back upstream as a pull request.

[Home Assistant](https://www.home-assistant.io) battery card, originally for [GivTCP](https://github.com/britkat1980/giv_tcp)
users. With `use_custom_sensors` it also works with other inverters / batteries (e.g. GoodWe, Marstek, Foxess, Zendure),
see [Using the card with other inverters](#using-the-card-with-other-inverters).

The card shows in a single card:

- battery state (charging / discharging / standby) as a coloured chip
- SOC % and stored energy, with a battery graphic and the reserve marked
- current charge / discharge power
- estimated time until full or until the reserve is reached, and the clock time it will happen
- SOC bar with reserve marker and the current power as % of the max. charge / discharge rate
- energy charged / discharged today and the reserve (Min. SoC)

Every value is clickable and opens the Home Assistant more-info dialog (history, statistics) of the entity it comes from.

![Preview](./preview.png)

## What is different from the original card

| Area            | Original                                              | This fork                                                                                         |
|-----------------|-------------------------------------------------------|---------------------------------------------------------------------------------------------------|
| Clicks          | only 4 elements, entity IDs always derived from GivTCP naming (custom sensors ignored, e.g. `sensor.undefined_soc`) | all values clickable, always opens the entity the value is read from (custom sensors respected) |
| Header          | `Battery \| DISCHARGING`                              | coloured state chip (icon + text), capacity on the right                                          |
| Daily energy / reserve | text only                                      | clickable tiles: charged today, discharged today, Min. SoC                                        |
| Reserve click   | –                                                     | optional `more_info_reserve_entity`, e.g. the inverter's DoD `number` entity                      |
| Language        | English only                                          | English + German, numbers / times / durations follow the HA language                             |
| Layout          | own styling                                           | HA look (tile-like surfaces, theme colours), fills its grid cell in sections views (12 × 5)       |
| Bar             | charge/discharge rate                                 | SOC with reserve marker, rate shown as label                                                      |

## Requirements

Either [GivTCP](https://github.com/britkat1980/giv_tcp) integrated into Home Assistant, or – for any other inverter –
entities for the values listed under [Custom Sensor Entity IDs](#custom-sensor-entity-ids).

## Installation (HACS custom repository)

1. [Install HACS](https://hacs.xyz/docs/use/) if you have not done so yet.
2. If the original `givtcp-battery-card` is installed via HACS, remove it first (both register `custom:givtcp-battery-card`).
   Your dashboard configuration is kept.
3. In Home Assistant go to HACS, click the three dots in the upper right corner and select **Custom repositories**.
4. Enter `https://github.com/mavo/givtcp-battery-card`, select **Dashboard** as type and add it.
5. Open the repository in HACS and download it. For pre-releases (`-beta`), enable showing beta versions in the download dialog.
6. Reload the browser (or clear the frontend cache in the companion app).

### Manual installation

1. Download `givtcp-battery-card.js` from the latest [release](https://github.com/mavo/givtcp-battery-card/releases).
2. Copy it to `/config/www/`.
3. Add `/local/givtcp-battery-card.js` as a JavaScript module under Settings → Dashboards → ⋮ → Resources.

## Usage

Edit your chosen dashboard and use the "Add Card" button to select the "GivTCP Battery Card" from the list.

## Options

| Name                                        | Type         | Requirement  | Description                                                                                                                                          | Default              |
|---------------------------------------------|--------------|--------------|------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------|
| `type`                                      | string       | **Required** | `custom:givtcp-battery-card`                                                                                                                         |                      |
| `entity`                                    | string       | **Required** | Home Assistant entity ID.                                                                                                                            | `none`               |
| `name`                                      | string       | Optional     | Card name                                                                                                                                            | `Battery`            |
| `soc_threshold_very_high`                   | number       | Optional     | When SOC is >= this, `soc_threshold_very_high_colour` is used for the icon colour                                                                    | `80`                 |
| `soc_threshold_high`                        | number       | Optional     | When SOC is >= this, `soc_threshold_high_colour` is used for the icon colour                                                                         | `60`                 |
| `soc_threshold_medium`                      | number       | Optional     | When SOC is >= this, `soc_threshold_medium_colour` is used for the icon colour                                                                       | `40`                 |
| `soc_threshold_low`                         | number       | Optional     | When SOC is >= this, `soc_threshold_low_colour` is used for the icon colour                                                                          | `20`                 |
| `soc_colour_input`                          | string       | Optional     | Input type for the colours. One of `rgb_picker` or `theme_var`                                                                                       | `rgb_picker`         |
| `soc_threshold_very_high_colour`            | array/string | Optional     | RGB value or theme variable name (e.g. `--success-color`) for icon colour when SOC >= `soc_threshold_very_high`                                      | `[0, 69, 23]`        |
| `soc_threshold_high_colour`                 | array/string | Optional     | RGB value or theme variable name (e.g. `--success-color`) for icon colour when SOC >= `soc_threshold_high`                                           | `[67, 160, 71]`      |
| `soc_threshold_medium_colour`               | array/string | Optional     | RGB value or theme variable name (e.g. `--success-color`) for icon colour when SOC >= `soc_threshold_medium`                                         | `[255, 166, 0]`      |
| `soc_threshold_low_colour`                  | array/string | Optional     | RGB value or theme variable name (e.g. `--success-color`) for icon colour when SOC >= `soc_threshold_low`                                            | `[219, 68, 55]`      |
| `soc_threshold_very_low_colour`             | array/string | Optional     | RGB value or theme variable name (e.g. `--success-color`) for icon colour when SOC < `soc_threshold_low`                                             | `[94, 0, 0]`         |
| `display_abs_power`                         | boolean      | Optional     | Display the battery power usage as an absolute (unsigned integer) value                                                                              | `false`              |
| `display_type`                              | number       | Optional     | Display type. 0: Wh, 1: kWh, 2: Dynamic                                                                                                              | `3`                  |
| `display_dp`                                | number       | Optional     | Round to decimal places for `display_type` kWh or Dynamic. 1 - 3                                                                                     | `3`                  |
| `icon_status_idle`                          | string       | Optional     | Icon for Idle battery status                                                                                                                         | `mdi:pause`          |
| `icon_status_charging`                      | string       | Optional     | Icon for Charging battery status                                                                                                                     | `mdi:arrow-up-bold`  |
| `icon_status_discharging`                   | string       | Optional     | Icon for Discharging battery status                                                                                                                  | `mdi:arrow-down-bold`|
| `display_battery_rates`                     | boolean      | Optional     | Display current charge/discharge rate as % of max.                                                                                                  | `true`               |
| `use_custom_dod`                            | boolean      | Optional     | Use custom DoD % to override GivTCP capacity & SoC values                                                                                            | `false`              |
| `custom_dod`                                | number       | Optional     | Custom DoD value as a percentage. Used when `use_custom_dod` is `true`                                                                               | `100`                |
| `calculate_reserve_from_dod`                | boolean      | Optional     | Use custom DoD value to also calculate the battery reserve value. Note - using this also affects the timers                                          | `false `             |
| `display_custom_dod_stats`                  | boolean      | Optional     | Display the derived custom DoD (capacity and reserve) stats                                                                                          | `true`               |
| `display_energy_today`                      | boolean      | Optional     | Display statistics for daily charge/discharge                                                                                                        | `true`               |
| `trickle_charge_filter`                     | boolean      | Optional     | Enable/disable trickle charge filter. If actual battery power < filter threshold, charge/discharge power will be displayed as zero and idle          | `false`              |
| `trickle_charge_filter_threshold`           | number       | Optional     | If trickle charge filter is enabled, and the battery power is less than this value (in W), charge/discharge power will be displayed as zero and idle | `25`                 |                      
| `use_custom_sensors`                        | boolean      | Optional     | Enable to override the automatically derived sensor Entity IDs with user defined Entity IDs                                                          | `false`              |
| `custom_soc`                                | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_soc` entity ID                                                                                   | `""`                 |
| `custom_battery_power`                      | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_battery_power` entity ID                                                                         | `""`                 |
| `custom_soc_kwh`                            | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_soc_kwh` entity ID                                                                               | `""`                 |
| `custom_discharge_power`                    | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_discharge_power` entity ID                                                                       | `""`                 |
| `custom_charge_power`                       | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_charge_power` entity ID                                                                          | `""`                 |
| `custom_battery_capacity_kwh`               | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_battery_capacity_kwh` entity ID                                                                  | `""`                 |
| `custom_battery_charge_energy_today_kwh`    | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_battery_charge_energy_today_kwh` entity ID                                                       | `""`                 |
| `custom_battery_discharge_energy_today_kwh` | string       | Optional     | Override the default `sensor.givtcp_INVERTOR_SERIAL_battery_discharge_energy_today_kwh` entity ID                                                    | `""`                 |
| `custom_battery_power_reserve`              | string       | Optional     | Override the default `number.givtcp_INVERTOR_SERIAL_battery_power_reserve` entity ID                                                                 | `""`                 |
| `custom_battery_charge_rate`                | string       | Optional     | Override the default `number.givtcp_INVERTOR_SERIAL_battery_charge_rate` entity ID                                                                   | `""`                 |
| `custom_battery_discharge_rate`             | string       | Optional     | Override the default `number.givtcp_INVERTOR_SERIAL_battery_discharge_rate` entity ID                                                                | `""`                 |
| `more_info_reserve_entity`                  | string       | Optional     | Entity opened when clicking the reserve / Min. SoC element, e.g. an inverter DoD `number` entity. Defaults to the reserve entity                    | `""`                 |
| `language`                                  | string       | Optional     | Override the language of the card (`en`, `de`). Empty = Home Assistant language. Also controls number and time formatting (e.g. `de-DE`, `en-GB`) | `""`                 |

## Interaction & localisation

* Clicking the state chip, SoC, stored energy, power, SoC bar, capacity and the daily charge / discharge / Min. SoC tiles opens the
  Home Assistant more-info dialog of the entity the value comes from. Custom sensors (`use_custom_sensors`) are respected.
* Texts and numbers follow the Home Assistant language setting (currently English and German, English as fallback).
  Use `language: de` (or e.g. `en-GB`) to override it for the card only.
* The card fills its grid cell in sections views (default size: 12 columns × 5 rows).
* State colours can be themed via `--gtbc-charging-color`, `--gtbc-discharging-color` and `--gtbc-idle-color`.

## Raw YAML example

```yaml
type: custom:givtcp-battery-card
entity: sensor.givtcp_abc123_invertor_serial_number
name: Battery
soc_threshold_very_high: 80
soc_threshold_high: 60
soc_threshold_medium: 40
soc_threshold_low: 20
soc_colour_input: rgb_picker
soc_threshold_very_high_colour:
  - 0
  - 69
  - 23
soc_threshold_high_colour:
  - 67
  - 160
  - 71
soc_threshold_medium_colour:
  - 255
  - 166
  - 0
soc_threshold_low_colour:
  - 219
  - 68
  - 55
soc_threshold_very_low_colour:
  - 94
  - 0
  - 0
display_abs_power: false
display_type: 3
display_dp: 3
icon_status_idle: mdi:pause
icon_status_charging: mdi:arrow-up-bold
icon_status_discharging: mdi:arrow-down-bold
display_battery_rates: true
use_custom_dod: true
custom_dod: 95
calculate_reserve_from_dod: true
display_custom_dod_stats: true
display_energy_today: true
trickle_charge_filter: false
trickle_charge_filter_threshold: 25
use_custom_sensors: false
custom_soc: "sensor.custom_entity_id_for_soc"
custom_battery_power: ""
custom_soc_kwh: "sensor.custom_entity_id_for_soc_kwh"
custom_discharge_power: ""
custom_charge_power: ""
custom_battery_capacity_kwh: ""
custom_battery_charge_energy_today_kwh: ""
custom_battery_discharge_energy_today_kwh: ""
custom_battery_power_reserve: ""
custom_battery_charge_rate: ""
custom_battery_discharge_rate: ""
```

## YAML example for using Them variable names as colours

```yaml
soc_colour_input: theme_var
soc_threshold_very_high_colour: --success-color
soc_threshold_high_colour: --success-color
soc_threshold_medium_colour: --warn-color
soc_threshold_low_colour: --error-color
soc_threshold_very_low_colour: --error-color
```

## Custom Sensor Entity IDs

Once the invertor serial entity ID has been defined, the card will attempt to derive the rest of the 
required sensors automatically. This default configuration should work for most systems, and users will generally
only need to define the `sensor.givtcp_abc123_invertor_serial_number` entity.

However, some systems may have non-standard entity IDs, or entity IDs that for one reason or another have been modified
by GivTCP. In this case, the card will display an error message listing the sensor entity IDs that it cannot find.

In this case, it is possible to set the `use_custom_sensors` configuration value to `true`, and set custom entity IDs.

For example, the card automatically derives `sensor.givtcp_INVERTOR_SERIAL_battery_power` as the sensor to use for
battery power. The user's system, however, is using `sensor.givtcp123_some_other_name_battery_power`. In this case,
the card will output an error stating that `sensor.givtcp_INVERTOR_SERIAL_battery_power` cannot be found.

Simple enable the `use_custom_sensors` option, and set the `custom_battery_power` value to
`sensor.givtcp123_some_other_name_battery_power`

This can be done via the card editor GUI, or directly in the `YAML` configuration, e.g.

```yaml
use_custom_sensors: true
custom_battery_power: "sensor.givtcp123_some_other_name_battery_power"
```

## Using the card with other inverters

The card was built for GivTCP, but works with any inverter as long as an entity exists for every value.
Set `use_custom_sensors: true` and define **all** `custom_*` entities. Values your integration does not provide
(e.g. separate charge/discharge power, stored energy or the reserve in %) can be created with
[template sensors](https://www.home-assistant.io/integrations/template/).

`entity` is still required by the card; any existing entity can be used when custom sensors are configured.

```yaml
type: custom:givtcp-battery-card
entity: sensor.battery_state_of_charge
name: Battery
use_custom_sensors: true
custom_soc: sensor.battery_state_of_charge                       # %
custom_battery_power: sensor.battery_power                       # W, + = discharging, - = charging
custom_charge_power: sensor.battery_charge_power                 # W, always >= 0 (template)
custom_discharge_power: sensor.battery_discharge_power           # W, always >= 0 (template)
custom_soc_kwh: sensor.battery_stored_energy                     # kWh (template: capacity × SoC)
custom_battery_capacity_kwh: sensor.battery_capacity             # kWh
custom_battery_charge_energy_today_kwh: sensor.today_battery_charge
custom_battery_discharge_energy_today_kwh: sensor.today_battery_discharge
custom_battery_power_reserve: sensor.battery_reserve             # % (e.g. template: 100 - DoD)
custom_battery_charge_rate: sensor.battery_max_charge_power      # W
custom_battery_discharge_rate: sensor.battery_max_discharge_power  # W
more_info_reserve_entity: number.inverter_depth_of_discharge     # optional
```

Tips:

* If your integration reports a battery mode (charge / discharge / standby), let the `custom_battery_power` template
  return `0` in standby. The card then shows the same state as the inverter.
* If power and mode can briefly contradict each other near 0 W, `trickle_charge_filter` hides small values.

## Multiple Invertors and Batteries

Multiple invertors and batteries are currently not supported natively in a single card instance. A separate card for each
invertor is recommended. However, a workaround is possible by creating "Combine the state of multiple sensors" Helpers
in HA to combine sensor values into a single entity, then point the card configuration to these instead.

For example, a GivEnergy Gateway/AIO system with two batteries will have two separate entities for 
`givtcp_SERIAL_charge_power`. A Helper entity can be created to combine these into a single entity:

```
sensor.givtcp_combined_charge_power:
  sensor.givtcp2_SERIAL_charge_power
  sensor.givtcp3_SERIAL_charge_powe
```

The `use_custom_sensors` config option can then be set to `true`, and `custom_charge_power` set to 
`sensor.givtcp_combined_charge_power`. The card will now use `sensor.givtcp_combined_charge_power` instead of
the default `sensor.givtcp_INVERTOR_SERIAL_charge_power` to query the data.
