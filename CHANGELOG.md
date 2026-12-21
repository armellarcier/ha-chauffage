# Changelog

All notable changes to ha-chauffage. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[semantic versioning](https://semver.org/) (before 1.0, a minor version may change the
installation or the data; stored data is always migrated automatically).

Each entry says whether the release **migrates stored data** and what to do when upgrading.

## [Unreleased]

## [0.12.3] - 2026-12-13

**A paused thermostat no longer shows as a problem in Home Assistant's *Maintenance*
dashboard.** No stored data is migrated.

### Upgrading

**From 0.12.x:** update from HACS, then restart Home Assistant.

**From 0.11.x:** follow the upgrade steps of 0.12.0, below.

To go back to 0.12.2, reinstall it from HACS. You need no backup.

### Fixed

- **A paused thermostat no longer shows as a problem** in Home Assistant's *Maintenance*
  dashboard. While you pause a thermostat, its *Not following its schedule* sensor is off, not
  unavailable (#218).

## [0.12.2] - 2026-12-13

**The card tells you when a thermostat doesn't follow its schedule, and three fixes for
overrides: a VTherm's timed preset, an unclean restart, and VTherm's central frost
protection.** No stored data is migrated.

### Upgrading

**From 0.12.x:** update from HACS, then restart Home Assistant and reload the page. Each
thermostat gets a new *Not following its schedule* binary sensor.

**From 0.11.x:** follow the upgrade steps of 0.12.0, below.

To go back to 0.12.1, reinstall it from HACS. You need no backup.

### Added

- **The card tells you when a thermostat doesn't follow its schedule** (#118). For example, the
  card shows "⚠ Expected Comfort · actual Eco" when an automation moved the thermostat away
  from its slot. Chauffage waits an hour after a command before it warns you, because a battery
  valve may apply a command late. A Versatile Thermostat with its window open now says "Window
  open · expected Comfort · actual Off", in place of "Window open · Comfort". A Versatile
  Thermostat in central frost protection says "Central frost protection".
  A thermostat unavailable for an hour says "Unavailable · expected Comfort".
- **A *Not following its schedule* binary sensor on each thermostat** (#118). It is on while the
  card shows the warning. Its attributes say what Chauffage expects and what the thermostat
  does. Use it to be told when a radiator stays off.

### Fixed

- **A Versatile Thermostat's timed preset is no longer an override** (#101). For example, you
  start a 30-minute boost from the VTherm card. Chauffage leaves the thermostat alone during
  the boost, and the card says "Timed preset until 21:30". When the boost ends, Chauffage sends
  its slot or its override. Before, the boost became a 2-hour override, and at its end VTherm
  could put back an old preset until the next slot. To stop a boost early, cancel it from the
  VTherm card. No stored data is migrated. Thanks to @arno0392, whose #197 found these cases.
- **An override comes back after an unclean restart (#154).** If Home Assistant stops without a
  clean shutdown, a thermostat can come back with its state from before the override. When Home
  Assistant starts, Chauffage now sends the override again to such a thermostat. A thermostat
  that still shows its override gets nothing. Reloading Chauffage sends no override again.
- **A VTherm gets its slot when its central mode leaves frost protection** (#103). In central
  frost protection, Versatile Thermostat refuses every preset but *frost*, without an error. A
  slot that started then was lost: back in *Auto*, the VTherm went back to its old preset until
  the next slot. Chauffage now leaves a VTherm alone while its central mode is in frost
  protection. When the central mode changes, Chauffage sends the VTherm its slot or its
  override.

## [0.12.1] - 2026-12-12

**Three fixes: the browser's back button on a thermostat's page, the preset names in the
logbook, and the option *Use the thermostats' presets*.** No stored data is migrated.

### Upgrading

**From 0.12.0:** update from HACS, then restart Home Assistant and reload the page.

**From 0.11.x:** follow the upgrade steps of 0.12.0, below.

To go back to 0.12.0, reinstall it from HACS. You need no backup.

### Fixed

- **The browser's back button on a thermostat's page with weeks not saved yet asks first** (#153).
  The save bar asks you to stay, leave without saving, or save and leave, as for the links of the
  page. Before, the page stayed without asking, and *Save* then failed with "not a climate
  entity".
- **The logbook names Chauffage's preset when you change a thermostat's preset by hand** (#155).
  For example, the logbook says "Boost", the name of your Chauffage preset, rather than the
  thermostat's own `boost`. An override from the card or a service already did.
- **Changing *Use the thermostats' presets* reaches the thermostats at once** (#156). Before,
  the thermostats kept the old kind of target until their next slot. For example, a Versatile
  Thermostat stayed on its preset after you turned the option off. Now Chauffage sends every
  thermostat its slot as soon as you save the option. A thermostat with an override keeps its
  override until it ends. Changing another option still sends nothing to the thermostats.

- **An air conditioner that cools no longer shows its override as heating** (#157). An
  automation can set an override to a preset alone, without an HVAC mode. The air conditioner
  then keeps cooling. The card showed this override as *Heat* when the schedule planned heat,
  and a preset tapped in the override block switched the air conditioner to heat. The card now
  shows the HVAC mode the thermostat runs in, and a preset tapped keeps it.

## [0.12.0] - 2026-12-12

**A shorter header for the schedule card, a view of one day, and a name for each thermostat.**
This release gathers 0.12.0-beta.1, 0.12.0-beta.2 and 0.12.0-beta.3, below, with the two
changes listed here. No stored data is migrated.

### Upgrading

**From 0.11.x:** update from HACS, then restart Home Assistant and reload the page. The header
of the schedule card changed: 0.12.0-beta.1, below, says where each control moved.

**From 0.12.0-beta.1, 0.12.0-beta.2 or 0.12.0-beta.3:** update from HACS, then restart Home
Assistant and reload the page.

**From 0.10.x:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.3, reinstall it from HACS. You need no backup. The names you chose stay in
the stored data, and 0.11.3 does not show them.

### Changed

- **The thermostats menu stays open after *Only*** (#181). You can then tick other thermostats
  without opening the menu again.
- **Untick *All* to show the first thermostat alone** (#181). Before, unticking *All* did nothing.

## [0.12.0-beta.3] - 2026-12-12

**A beta: name each thermostat in the panel** (#200). Install it to try it. The integration and
the card change. No stored data is migrated.

### Upgrading

**From 0.12.0-beta.2, 0.12.0-beta.1 or 0.11.x:** update from HACS, with beta versions enabled,
then restart Home Assistant and reload the page.

**From 0.10.x:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.3, reinstall it from HACS. You need no backup. The names you chose stay in
the stored data, and 0.11.3 does not show them.

### Added

- **Name a thermostat in the panel** (#200). In the *Thermostats* tab, open the thermostat's ⋮
  menu, then *Rename*, and type a name. The panel and every card show this name. From Home
  Assistant 2025.11, the name can also be made of pieces, for example the area and then the
  entity. *Apply to all thermostats* gives every thermostat the same pieces. A card's own `name`
  for a thermostat still comes first, in that card. See
  [Name a thermostat](docs/panel.md#name-a-thermostat).

### Fixed

- **A thermostat without a name shows its own name again** (#200). From Home Assistant 2025.10,
  the panel and the cards put the device's name before the thermostat's, for example *Bedroom
  valve Bedroom*. The *Presets* tab was then too wide for a phone. Chauffage now shows the
  thermostat's name, as Home Assistant shows it.

## [0.12.0-beta.2] - 2026-12-05

**A beta: the panel lists the thermostats by name on every page** (#187), as 0.11.3 does. The
card changes, the integration does not. No stored data is migrated.

### Upgrading

**From 0.12.0-beta.1 or 0.11.x:** update from HACS, with beta versions enabled, then restart
Home Assistant and reload the page.

**From 0.10.x:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.3, reinstall it from HACS. You need no backup.

### Changed

- **The panel lists the thermostats by name on every page** (#187). A schedule's page and the
  *Presets* tab now sort the thermostats by name, as the *Thermostats* tab does. Before, they
  showed the thermostats in the order you added them. A card on a dashboard keeps the order of
  its configuration.

## [0.12.0-beta.1] - 2026-12-05

**A beta: a shorter header for the schedule card, and a view of one day** (#181). Install it to
try it. The card changes, the integration does not. No stored data is migrated.

### Upgrading

**From 0.11.x:** update from HACS, with beta versions enabled, then restart Home Assistant and
reload the page.

**From 0.10.x:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.2, reinstall it from HACS. You need no backup.

### Added

- **See one day for every thermostat** (#181). Tap *Day* in the header of the schedule card. The
  card shows today, with one row for each thermostat. Tap another day in the line of days to see
  that day, for example Saturday. Each device remembers *Week* or *Day*.
- **Show one thermostat alone in one tap** (#181). Tap *Only* on a thermostat's row, in the
  thermostats menu.

### Changed

- **The header of the schedule card is shorter** (#181). On a phone, the header took half the
  screen. Some controls moved:
  - The chips of the thermostats, *Multiple* and *All* became the thermostats menu. Tick the
    thermostats to show, or tap *Only* or *All*. Ctrl-click and Shift-click on a chip are gone.
  - The tabs of the schedules became the schedule menu, at the top left. The actions of a
    schedule's ⋮, for example *Rename…*, and *New schedule* are in the schedule menu too.
  - The links to the thermostats moved to the thermostats menu, on each thermostat's row.
  - *History* became an icon, at the top right.

## [0.11.2] - 2026-12-01

**The repair about the *Planned preset* sensor no longer warns everyone** (#125). No stored data
is migrated.

### Upgrading

**From 0.11.0 or 0.11.1:** update from HACS, then restart Home Assistant.

**From 0.10.x:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.1, reinstall it from HACS. You need no backup.

### Fixed

- **The repair about the *Planned preset* sensor no longer warns everyone** (#125). The repair
  showed as soon as the sensor was enabled, and said that Chauffage would remove the sensor.
  The sensor stays. The repair now shows only when an automation, a script or a template helper
  reads one of the deprecated attributes below, and it lists them.

### Added

- **The *Planned preset* sensor says what the slot running now sends** (#125). Its new
  `preset_mode` and `temperature` attributes are named like a climate entity's, as on the
  *Next change* sensor. For example, an automation can set a heater without presets to the
  temperature of the slot that just started.

### Changed

- **The `hvac_mode` attribute of the *Planned preset* sensor gives `heat` on a heater**, as a
  climate entity does. It gave nothing before.

### Deprecated

- **Six attributes of the *Planned preset* sensor** (#125): `next_preset`, `next_preset_name`,
  `next_hvac_mode`, `next_start`, `target` and `temperatures`. Chauffage will remove them in
  0.12 at the earliest. For the next slot, read the *Next change* sensor. The sensor itself is
  no longer deprecated.

## [0.11.1] - 2026-11-30

**This release fixes a Versatile Thermostat that Chauffage could stop scheduling.** No stored data is
migrated: the data stays in version 7.

### Upgrading

**From 0.11.0:** update from HACS, then restart Home Assistant.

**From 0.10.0 or 0.10.1:** follow the upgrade steps of 0.11.0, below.

To go back to 0.11.0, reinstall it from HACS. You need no backup.

### Fixed

- **A Versatile Thermostat over a valve gets its slots and its overrides again** (#177). A
  VTherm can copy an HVAC mode of its valve that the VTherm does not offer. For example, the
  button of a Sonoff TRVZB switches the valve to its own Auto mode. Chauffage then sent this
  thermostat no slot, and a change on the thermostat started no override. Chauffage now
  ignores an HVAC mode that the VTherm does not offer, and reads the HVAC mode the VTherm
  shows.

## [0.11.0] - 2026-11-29

**The code of Chauffage is rewritten, to make it easier to maintain.** Chauffage behaves as
0.10.1 does, with the two changes below. This release gathers 0.11.0-alpha.1 and 0.11.0-alpha.2, below, with the fix listed
here. No stored data is migrated: the data stays in version 7. Chauffage now requires Versatile
Thermostat 10.5 or later.

### Upgrading

**From 0.10.0, 0.10.1-beta.1 or 0.10.1:**

1. **Update Versatile Thermostat to 10.5 or later first**, if you use it. An older Versatile
   Thermostat turned off by itself would be taken for one turned off by hand.
2. Update from HACS, then restart Home Assistant and reload the page.
3. Watch your thermostats for a day. If one does something you don't expect, its logbook says
   what Chauffage sent and why. Please report it in an issue.

To go back, reinstall 0.10.1 from HACS. You need no backup.

Also check these points:

- **From the v0.1 package, install 0.10.1 first.** Chauffage no longer imports the data of the
  v0.1 package. Install 0.10.1, follow its upgrade steps, then update to this release.
- **Read the target of an override in your automations.** The override events and the override
  sensors no longer carry `kind` and `value`, the format before 0.10. Read `target` instead, for
  example `{"temperature": 21.5}`.
- **Installed without HACS? Unzip `ha-chauffage.zip` into `custom_components/chauffage/`.** The
  ZIP of a release now holds the files of the integration at its root, with the card built.

**From 0.11.0-alpha.1 or 0.11.0-alpha.2:** update from HACS, then restart Home Assistant and
reload the page.

### Added

- **Turn rooms on and off yourself** (#159), new since 0.10.0 and also in 0.10.1. Turn off the
  setting *Control the HVAC mode*, and Chauffage leaves the HVAC mode to you.

### Changed

- **The more-info dialog follows your Home Assistant profile.** Its week uses the language of
  your profile and groups identical days, whatever the options of your dashboard cards.
- **An override from the card says when it ends.** After the card's *Off*, or "until the next
  slot", the card shows that the override ends at the next slot, as for a change by hand.

### Removed

- **The import of the v0.1 package.**
- **The support of Versatile Thermostat before 10.5.**

### Fixed

- **The options no longer fail while Chauffage is stopped** (#159). If Chauffage is not running,
  the options keep *Control the HVAC mode* as it is and say why. Your other settings still
  save. A name in the list of the slots that change is now shown as you typed it.

## [0.11.0-alpha.2] - 2026-11-28

**A second alpha: install it only to try it.** It brings the rewrite the setting of
0.10.1-beta.1: you can turn rooms on and off yourself again (#159). The stored data does not
change format.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
You can upgrade from 0.11.0-alpha.1 directly. No stored data is migrated.

From 0.10.0, follow the upgrade steps of 0.11.0-alpha.1 below.

### Added

- **Turn rooms on and off yourself** (#159). Turn off the new setting *Control the HVAC mode*,
  and Chauffage leaves the HVAC mode to you, as before 0.10. Turning a thermostat off or on by
  hand is then not an override, and a thermostat that you turned off stays off. A Versatile
  Thermostat keeps getting its slots while it is off.
  - Set it for the house in the ⚙ of the Chauffage panel or in the integration's options, or
    for one thermostat behind the ⚙ of its page in the panel.
  - Before the setting turns off, the panel or the options list the slots that change. A slot without a
    preset, such as *Off*, is removed. A *Heat* or *Cool* slot loses its HVAC mode.
  - The setting is on by default: nothing changes when you upgrade.

## [0.11.0-alpha.1] - 2026-11-27

**An alpha: install it only to try it.** The code of the integration and of the card is
rewritten, to make Chauffage easier to maintain. Chauffage should behave as 0.10.0 does. The
automated tests and two test campaigns on test Home Assistants pass, but no real installation
has run it yet.

No stored data is migrated: the data stays in version 7, as in 0.10.0. To go back, reinstall
0.10.0 from HACS. You need no backup.

### Upgrading

**From 0.10.0:**

1. **Update Versatile Thermostat to 10.5 or later first**, if you use it. Chauffage now
   requires Versatile Thermostat 10.5. An older Versatile Thermostat turned off by itself would
   be taken for one turned off by hand.
2. Update from HACS, with beta versions enabled, then restart Home Assistant and reload the
   page.
3. Watch your thermostats for a day. If one does something you don't expect, its logbook says
   what Chauffage sent and why. Please report it in an issue.

Also check these points:

- **From the v0.1 package, install 0.10.0 first.** Chauffage no longer imports the data of the
  v0.1 package. Version 0.10.0 is the last release that imports it. Install 0.10.0, follow its
  upgrade steps, then update to this release.
- **Read the target of an override in your automations.** The override events and the override
  sensors no longer carry `kind` and `value`, the format before 0.10. Read `target` instead, for
  example `{"temperature": 21.5}`.
- **Installed without HACS? Unzip `ha-chauffage.zip` into `custom_components/chauffage/`.** The
  ZIP of a release now holds the files of the integration at its root, with the card built.
  HACS installs this ZIP by itself.

### Changed

- **The more-info dialog follows your Home Assistant profile.** Its week uses the language of
  your profile and groups identical days, whatever the options of your dashboard cards.
- **An override from the card says when it ends.** After the card's *Off*, or "until the next
  slot", the card shows that the override ends at the next slot, as for a change by hand.

### Removed

- **The import of the v0.1 package.** The setup no longer offers to import the package, and the
  repair that explains how to remove the package is gone.
- **The support of Versatile Thermostat before 10.5.**

## [0.10.1] - 2026-11-29

**You can turn rooms on and off yourself again** (#159). This release is 0.10.1-beta.1, below,
without changes. The stored data does not change format.

### Upgrading

Update from HACS, then restart Home Assistant and reload the page. You can upgrade from 0.10.0
or 0.10.1-beta.1 directly. No stored data is migrated.

## [0.10.1-beta.1] - 2026-11-28

**A beta: you can turn rooms on and off yourself again** (#159). Install it to try it. The
stored data does not change format.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
You can upgrade from 0.10.0 directly. No stored data is migrated.

### Added

- **Turn rooms on and off yourself** (#159). Turn off the new setting *Control the HVAC mode*,
  and Chauffage leaves the HVAC mode to you, as before 0.10. Turning a thermostat off or on by
  hand is then not an override, and a thermostat that you turned off stays off. A Versatile
  Thermostat keeps getting its slots while it is off.
  - Set it for the house in the ⚙ of the Chauffage panel or in the integration's options, or
    for one thermostat with the ⚙ of its page in the panel.
  - Before the setting turns off, the panel or the options list the slots that change. A slot without a
    preset, such as *Off*, is removed. A *Heat* or *Cool* slot loses its HVAC mode.
  - The setting is on by default: nothing changes when you upgrade.

## [0.10.0] - 2026-11-25

**A slot says what the device does, not only how warm.** A slot can turn a thermostat off, and on
an air conditioner it chooses *Heat*, *Cool*, *Heat/Cool*, *Dry*, *Auto* or *Fan only*. This
release gathers 0.10.0-alpha.1 to 0.10.0-alpha.4, below, with the additions listed here. The
stored data is migrated (version 7). Home Assistant 2025.1 or later.

### Highlights

- **A slot can turn a thermostat off, and choose the HVAC mode of an air conditioner** (#61,
  #91, #96).
- **A change by hand is an override on what you changed**: the HVAC mode, the setpoint, or both.
  Turning a thermostat off by hand is an override too (#91).
- **A *Next change* sensor for each thermostat, for preheating tools** (#82).
- **Two new cards, as prototypes**: *Rooms*, one row per thermostat, and *Heating summary*, a
  floor or the house in one row.

### Upgrading

**From 0.9.0:**

1. **Make a full backup of Home Assistant first.** Version 0.9.0 does not know version 7 of the
   stored data. To go back to 0.9.0, restore that backup.
2. Update from HACS, then restart Home Assistant and reload the page.
3. Read the points to check in the upgrade steps of 0.10.0-alpha.1, below. For example, an air
   conditioner that heats and cools now heats unless a slot says *Cool*.
4. The *Planned preset* sensor is deprecated. If one is enabled, a repair in **Settings →
   Repairs** lists it. Move your automations to the *Next change* sensor. The *Planned preset*
   sensor will be removed in 0.12 at the earliest.

**From 0.10.0-alpha.4:** update from HACS, then restart Home Assistant and reload the page. No
stored data is migrated.

### Added

- **The *Rooms* card** (`custom:chauffage-rooms-card`), a prototype. It shows one dense row per
  thermostat, drawn like Home Assistant's Tile card. Each row says what the thermostat does now
  and what comes next, for example "Éco → Confort 06:30". Its − and + and its HVAC mode button
  act as the thermostat's own controls, so Chauffage turns a change into an override.
- **The *Heating summary* card** (`custom:chauffage-summary-card`), a prototype. It shows a
  floor or the house in one row: its temperature, how many thermostats heat or cool, the
  overrides and the schedules. A tap elsewhere runs the card's `tap_action`, for example to open
  a pop-up of the rooms.

Both cards have a visual editor. See [Installation](docs/installation.md#5-add-a-list-of-rooms-and-a-summary-optional).

### Fixed

- **You can reach every button of a slot again** (#127). On the dashboard card, the save bar
  hid the bottom of a slot's popover once *More settings* was open, for example *Delete*. A
  popover now goes over the save bar. When a popover doesn't fit above or below its slot, its
  settings scroll, and its buttons stay in sight.

## [0.10.0-alpha.4] - 2026-11-22

**A fourth alpha: install it only to try it, on a Home Assistant you can restore.** It deprecates
the *Planned preset* sensor for the *Next change* sensor.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
You can upgrade from 0.10.0-alpha.3 directly. No stored data is migrated.

The *Planned preset* sensor is deprecated. If one is enabled, a repair in **Settings → Repairs**
lists it, with the automations and scripts that use it. Move them to the *Next change* sensor.
Before you disable the *Planned preset* sensors, check that no other integration reads them. The
sensor will be removed in 0.12 at the earliest.

From 0.9.0, follow the upgrade steps of 0.10.0-alpha.1 below. Make a full backup of Home
Assistant first.

### Deprecated

- **The *Planned preset* sensor** (#125). The *Next change* sensor answers the same question
  better: it sees overrides and the slots after midnight.

## [0.10.0-alpha.3] - 2026-11-22

**A third alpha: install it only to try it, on a Home Assistant you can restore.** It adds a
*Next change* sensor for preheating tools.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
You can upgrade from 0.10.0-alpha.2 directly. No stored data is migrated.

Each scheduled thermostat gets a new *Next change* sensor, enabled by default.

From 0.9.0, follow the upgrade steps of 0.10.0-alpha.1 below. Make a full backup of Home
Assistant first.

### Added

- **A *Next change* sensor for each thermostat, for preheating tools** (#82). The sensor says
  when Chauffage next changes the thermostat, and to what. Its attributes are named like a
  `climate` entity's, for example `hvac_mode`, `preset_mode` and `temperature`, so a tool can
  send them as they are. With an override, the next change is the end of the override. A
  preheating tool that applies the next slot early with a parent context creates no override.
  [Preheating tools](docs/preheating.md) describes the sensor and this convention.

### Changed

- **The documentation has a page for each topic.** The README now presents Chauffage and its
  installation. The other topics have their own page in `docs/`, in English and in French, for
  example [Overrides](docs/overrides.md). An old link to a section of the README still works:
  it lands on a table at the end of the README, which links to the new page.

## [0.10.0-alpha.2] - 2026-11-21

**A second alpha: install it only to try it, on a Home Assistant you can restore.** It fixes what
the exploratory tests of 0.10.0-alpha.1 found in the override block, and how Chauffage sends a
new HVAC mode.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
You can upgrade from 0.10.0-alpha.1 directly. No stored data is migrated.

From 0.9.0, follow the upgrade steps of 0.10.0-alpha.1 below. Make a full backup of Home
Assistant first.

### Fixed

- **The override block shows the temperature of the preset you tap** (#112). With a Versatile
  Thermostat whose window is open, *Boost* showed the window's frost setpoint, for example 7 °C.
  A tap on + then made an override at 8 °C.
- **Back from *Fan only*, an override keeps the setpoint the air conditioner shows** (#112).
  For example, set *Cool* at 22 °C, then *Fan only*, then *Cool*: the override cools at 22 °C.
  Before, it went back to the preset planned now. *Dry* and *Auto* work the same way, and so
  does a new override during a *Fan only* slot. An air conditioner that shows no setpoint still
  gets the preset planned now.
- **A thermostat gets its whole setpoint when its HVAC mode changes** (#112). Chauffage now
  sends a thermostat its target as a Home Assistant scene does. If the thermostat shows the
  whole target, Chauffage sends nothing. Otherwise, it sends everything: the HVAC mode, the
  setpoint, the preset and the fan. Before, an air conditioner that already showed 20 °C in
  *Fan only* only got *Cool*, and could then cool at another setpoint.
- **In French, the full names of the HVAC modes are Home Assistant's** (#91). A sentence of the
  card, the logbook and the `chauffage.set_override` action say *Ventilation uniquement* and
  *Automatique*, as the more-info dialog of Home Assistant does. The logbook said
  "ventilation", which read like the fan speed in "ventilation 3". The buttons keep their short
  names, for example *Clim* and *Ventilation*.

## [0.10.0-alpha.1] - 2026-11-21

**An alpha: install it only to try it, on a Home Assistant you can restore.** This version
changes a lot: how Chauffage reads and sends the HVAC mode, and how a change by hand becomes an
override. The automated tests and a test Home Assistant pass, but no real installation has run
it yet.

**A slot says what the device does, not only how warm.** A slot can turn a thermostat off, and
on an air conditioner it chooses *Heat*, *Cool*, *Heat/Cool*, *Dry*, *Auto* or *Fan only*. The
stored data is migrated (version 7).

### Upgrading

1. **Make a full backup of Home Assistant first.** Version 0.9.0 does not know version 7 of the
   stored data. To go back to 0.9.0, restore that backup.
2. Update from HACS, with beta versions enabled, then restart Home Assistant and reload the
   page.
3. Watch your thermostats for a day. If one does something you don't expect, its logbook says
   what Chauffage sent and why. Please report it in an issue.

Your weeks don't change, and neither do the heating temperatures of your presets. Check these
points if they concern you:

- **An air conditioner that heats and cools now heats unless a slot says *Cool*.** It switches
  to heat at the restart that follows this update. To make it cool, open the ⋮ menu of a day of
  its week, tap *All cool*, then *Save*.
- **A thermostat turned off by hand turns back on** at the restart that follows this update.
  From now on, turning a thermostat off by hand is an override, which ends at its next slot. To
  keep a thermostat off, pause its control or give it a schedule whose slots are *Off*. A
  thermostat that a script turns off stays off until its next slot, as before.
- ***Eco*, *Comfort* and *Boost* get a temperature when cooling**: 27, 25 and 23 °C. *Frost
  protection* and your own presets get none, so an air conditioner doesn't offer them in *Cool*.
  Check them in the *Presets* tab.
- **Your automations keep working.** The override events and sensors gain a `target` attribute
  and keep `kind` and `value`. `chauffage.set_override` now refuses a call that contradicts
  itself, for example `off` with a temperature (see [Services](README.md#services)).

### Added

- **A slot can turn a thermostat off** (#91, #96). See
  [Turn a thermostat off from a slot](README.md#turn-a-thermostat-off-from-a-slot).
- **A slot chooses the HVAC mode of an air conditioner**, and its fan and vanes (#61, #91). See
  [The HVAC mode first](README.md#the-hvac-mode-first-the-air-conditioners) and
  [Fan only, dry and auto](README.md#fan-only-dry-and-auto).
- **A preset has a temperature and a color when heating, and when cooling** (#91). See
  [What a preset does on each thermostat](README.md#what-a-preset-does-on-each-thermostat).
- **Turning a thermostat off by hand is an override** (#91). The new setting *Turned off* says
  how long it lasts. See [Turn a thermostat off by hand](README.md#turn-a-thermostat-off-by-hand).
- **A change by hand is an override on what you changed** (#91): the HVAC mode, the setpoint,
  or both.
- **The thermostat card says why a Versatile Thermostat protects itself**: "Window open" or
  "Auto stop".
- **`chauffage.set_override` takes an HVAC mode**, and a range for *Heat/Cool*. The new event
  `chauffage_override_end_changed` says when only the end of an override changes. See
  [Services](README.md#services) and [Events](README.md#events).
- **Short slots are easier to open and to cut on a phone.**

### Changed

- **Chauffage applies a slot like a scene**, in Home Assistant's order: the HVAC mode, then the
  setpoint, then the preset. A thermostat that lists the preset `none`, for example a Daikin,
  leaves its preset before it gets a setpoint.
- **A Versatile Thermostat turned off by its window or its auto start/stop is left alone**
  (#92). Versatile Thermostat turns it back on.
- **"Pause" is now "Pause control".**
- **On a thermostat card, an override is folded.** *Change* unfolds it.

### Fixed

- **An override you set for a while keeps its end.** A thermostat that left the override by
  itself and came back to it, for example a Versatile Thermostat leaving its safety mode, cut
  the override short: a 72-hour override ended 2 hours later.

## [0.9.0] - 2026-11-18

**You choose when an override ends, and what other users may change.** This release gathers
0.9.0-beta.1 to 0.9.0-beta.4, below, with one addition since 0.9.0-beta.4: the panel's name in
the sidebar. No stored data is migrated. Home Assistant 2025.1 or later.

### Highlights

- **Choose how long an override lasts** (#83): for the override duration, until the next slot,
  or the first of the two. A new settings dialog holds this setting.
- **An access level for users who are not administrators** (#99): *Use*, *Plan* or *Set up*.
- **The *Frost protection* window of a Versatile Thermostat no longer makes an override** (#92).
- **You can rename the Chauffage panel in the sidebar** (#104).

### Upgrading

Update from HACS, restart Home Assistant, then reload the browser page. You can upgrade from 0.8
or from any 0.9.0 beta directly.

- **Overrides keep lasting the override duration, 2 hours by default.** The new setting *End of
  overrides* changes nothing until you choose another end.
- **Users who are not administrators keep the rights they had.** The access level starts on
  *Use*: overrides, pause and active schedule.

### Added

- **You can rename the Chauffage panel in the sidebar** (#104). Set the option *Name in the
  sidebar*, for example to *Planning* if you already have a dashboard called *Thermostats*. The
  panel and the cards' links use the same name, even when the panel is out of the sidebar. To
  get *Chauffage* back, empty the field.

## [0.9.0-beta.4] - 2026-11-13

The fourth beta of 0.9.0, with **a fix for the open windows of Versatile Thermostat** (#92).

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

No stored data is migrated.

### Fixed

- **The *Frost protection* window of a Versatile Thermostat no longer makes an override on a
  temperature slot** (#92). With this window action, VTherm sets its frost setpoint while the
  window is open. On a temperature slot, Chauffage took this setpoint for a change by hand. If
  the slot changed while the window was open, the thermostat then kept the old slot's setpoint
  for 2 hours once the window closed. Chauffage now reads the preset and the setpoint VTherm was
  asked for, in its `requested_state`. VTherm publishes `requested_state` since its version 8.

  With the *Turn off* window action, a valve that reports its own setpoint when it turns off
  could also make an override. Versatile Thermostat 10.6.4 fixes this case.

## [0.9.0-beta.3] - 2026-11-11

The third beta of 0.9.0, with **the access level of users who are not administrators** (#99).

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

No stored data is migrated. The access level starts on *Use*, so users who are not
administrators can do what they did before.

### Added

- **An access level for users who are not administrators** (#99). An administrator chooses what
  the other users may change: *Use* (overrides, pause, active schedule, as before), *Plan* (also
  the weeks and the schedules, from the cards) or *Set up* (also the Chauffage panel). Choose it
  in the settings of the Chauffage panel, or in the integration's options. See
  [Who may change what](README.md#who-may-change-what).

### Fixed

- **A user who is not an administrator can no longer start editing a week that the save then
  refuses.** With *Use*, the weeks are read only.
- **A read-only user can no longer change an override with `chauffage.set_override` or
  `chauffage.clear_override`.** These services now need the control of the thermostat, as Home
  Assistant's services that target an entity do. Automations are not affected.

## [0.9.0-beta.2] - 2026-11-05

The second beta of **the end of overrides** (#83), with the fix of 0.8.3.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

No stored data is migrated.

### Fixed

- **A Versatile Thermostat gets its preset when Home Assistant restarts** (#93). Before, a VTherm
  planned on *Comfort* could get 20 °C with the preset `none` instead of the preset `comfort`.
  The VTherm then kept that temperature until its next slot. VTherm builds its presets once Home
  Assistant has started, at the same moment Chauffage sets the thermostats to their slots.
  Chauffage now waits until a thermostat shows a setpoint or a preset, then sets it to its slot.

## [0.8.3] - 2026-11-05

No stored data is migrated.

### Fixed

- **A Versatile Thermostat gets its preset when Home Assistant restarts** (#93). Before, a VTherm
  planned on *Comfort* could get 20 °C with the preset `none` instead of the preset `comfort`.
  The VTherm then kept that temperature until its next slot. VTherm builds its presets once Home
  Assistant has started, at the same moment Chauffage sets the thermostats to their slots.
  Chauffage now waits until a thermostat shows a setpoint or a preset, then sets it to its slot.

### Upgrading

Update from HACS, restart Home Assistant, then reload the browser page.

## [0.9.0-beta.1] - 2026-11-04

The first beta of **the end of overrides** (#83): you choose how long a setpoint changed by hand
lasts, in a new settings dialog.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

No stored data is migrated. A setpoint changed by hand still lasts the override duration, 2 hours
by default: the new settings below change nothing until you choose another end.

### Added

- **Choose how long an override lasts** (#83). The new setting *End of overrides* has three
  choices. *For the override duration* is the default and keeps today's behavior. *For the
  override duration, or less if a slot starts first* ends the change at the next slot if that
  slot comes first. *Until the next slot* keeps the change until the next slot, however far, as
  on a classic thermostat. Say you raise the living room at 21:30, and eco starts at 22:30: with
  a next-slot choice, the living room goes back to eco at 22:30, not at 23:30. A slot that starts
  less than 15 minutes after your change does not count. An end that you choose on the card, or
  that an automation gives to `chauffage.set_override`, stays as it is.
- **A settings dialog** (#83). The dialog opens on top of the page you are on, without leaving
  it: from the reason of an override's end, from the ⚙ of the Chauffage panel, and from the
  panel's notices. Close it, or press your browser's Back, and you are back where you were, with
  the more-info dialog or the card's popover still open. Its *Overrides* section shows the
  *Duration* and the three ends.
  You type the duration in hours and minutes, as a time, for example `2:45`, or move it by 15
  minutes with its small arrows. *Other Chauffage options*, at its foot, opens the integration's
  page, where *Configure* holds the other options. Existing users see a one-time notice about the
  new setting on the *Thermostats* tab.
- **The override duration is any whole number of minutes**, from 15 minutes to 24 hours, in the
  panel, the options and the number entity. For example, 50 minutes.
- **Two entities on the *Chauffage* device** (#83): the select *End of overrides*
  (`select.chauffage_manual_override_end`) and the number *Override duration*
  (`number.chauffage_override_duration`). An automation can change the settings with them. The
  panel, the options and the entities always agree.
- **The override block says why the override ends then** (#83), for example "today, at the next
  slot" or "today, 2 h after the change". An administrator taps these words to open the settings
  dialog. You find the block in the thermostat's more-info dialog, on the thermostat
  card, and in the card's override popover.
- **Until the next slot, for one override** (#83). A button under the override, for example
  "Until 17:30 (next slot)", sets its end to the next slot, whatever the setting.
- **The logbook and the events say why a change by hand ends** (#83). The logbook says "until
  the next slot" when the override starts, and "override ended at the next slot" or "override
  ended after 2 h" when it expires. The override events carry `start` and `ends_at`.
- **The panel's next steps say what a change by hand does** (#83), with a button that opens
  the settings dialog.

### Fixed

- **An override started in the hour repeated when summer time ends lasts its full duration.**
  Before, an override started at 2:10 winter time with a 30-minute duration ended at 2:40 summer
  time, an hour before it started. Chauffage then ended it at once and undid your change.

## [0.8.2] - 2026-11-04

No stored data is migrated.

### Fixed

- **The cards and the panel get their data again after Home Assistant restarts**, even when the
  page stays open, as in the companion app. Before, a card could stay on its former data, or on
  "…", until you reloaded the page.
- **The Chauffage panel no longer shows an empty page under its tabs.** The panel now says what
  the cards say: "…" while the data comes, or that Home Assistant must be restarted to finish an
  update.

### Upgrading

Update from HACS, restart Home Assistant, then reload the browser page.

## [0.8.1] - 2026-11-04

No stored data is migrated.

### Fixed

- **The Chauffage panel asks you to reload the page after an update**, instead of showing a blank
  page. Home Assistant could serve the former card from its cache next to the new panel.
- **One click on *Reload* finishes an update, in the companion app too.** Before, the first reload
  could show the former page again. The *Reload* button now empties Home Assistant's cache first.

### Upgrading

Update from HACS, restart Home Assistant, then reload the browser page. If the panel asks you to
reload the page, click *Reload*.

## [0.8.0] - 2026-11-04

**The Chauffage panel and a device per scheduled thermostat** (#57). This release gathers
0.8.0-alpha.1 to 0.8.0-beta.3, below, with three changes since 0.8.0-beta.3 for thermostats that
are turned off or unavailable. No stored data is migrated. Home Assistant 2025.1 or later.

### Highlights

- **The Chauffage panel**, in the sidebar, for administrators. The panel holds the thermostats,
  the schedules and their activation rules, and the presets. Each thermostat and each schedule
  has a page of its own.
- **A device per scheduled thermostat.** The device holds the thermostat's Chauffage entities.
  Its *Visit* button opens the thermostat's page in the panel.
- **The schedule card keeps only the weeks.** The *Presets*, *Rules* and *Thermostats* views
  moved to the panel.
- **Every user who may control a thermostat can change its override and pause it**, not only
  administrators.
- **A Versatile Thermostat that is turned off keeps getting its slots**, so it starts again on
  the right preset (#74).

### Upgrading

Update from HACS, restart Home Assistant, then reload the browser page. You can upgrade from 0.7
or from any 0.8 pre-release directly.

- **Your schedules, weeks, presets, overrides and rules stay as they are.** The stored data of
  0.7 needs no migration. From 0.6, Chauffage migrates the stored data at start, as 0.7 does.
- **Chauffage creates the new devices at start**, and moves its entities to them. The entities
  keep their ids, so your dashboards and automations that use them keep working.
- **An automation that targets the thermostat's device no longer finds Chauffage's entities.**
  Target the scheduled thermostat's device, or the entities, instead.
- **Some entities get a new name.** An entity moves to the scheduled thermostat's device and
  takes its name: for example *Vanne salon Override* becomes *Salon Override*. Rename the entity
  in Home Assistant if you prefer its former name.
- **An automation that tests `source == "card"` no longer sees the changes made in the panel.**
  The `source` of `chauffage_override_started` and `chauffage_schedule_activated`, and the
  `reason` of `chauffage_override_ended`, are `panel` for them.
- **The card's views moved to the Chauffage panel.** Open *Chauffage* in the sidebar to set the
  presets, the rules and the thermostats.

### Changed

- **A Versatile Thermostat that is turned off gets its slots and its override, whatever turned it
  off** (#74). Before, only a VTherm turned off by its auto start/stop got them. VTherm keeps the
  preset while it is off and stays off, so it starts again on the right preset. Chauffage now
  recognizes a VTherm by its integration, not by the attributes it publishes. This also fixes a
  VTherm whose auto start/stop had just turned it off, before it published why.

### Fixed

- **An override set on a thermostat that is turned off waits until the thermostat is turned
  back on**, as the README says. Before, Chauffage sent it at once, and some thermostats, such as
  Tado, turn heating back on when they get a setpoint. A Versatile Thermostat still gets it at
  once.
- **An override set on an unavailable thermostat is sent when the thermostat is back online.**
  Before, the thermostat came back on its slot and never got the override.

## [0.8.0-beta.3] - 2026-11-01

The third beta of the **Chauffage panel** and of a **device per scheduled thermostat** (#57), with
the fix of 0.7.1 for Versatile Thermostat's auto start/stop (#74).

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
No stored data is migrated. **You can upgrade from 0.7 or from an earlier 0.8 beta directly.**

### Fixed

- **A Versatile Thermostat turned off by its auto start/stop gets its slots again** (#74). Before,
  Chauffage left it alone like a thermostat turned off by hand. The thermostat then missed the
  next comfort slot and never started again. A thermostat turned off by hand is still left alone.
- **No warning on an override for a Versatile Thermostat turned off by its auto start/stop.** The
  card and the more-info dialog warn only when the override waits for the thermostat to be turned
  back on.

## [0.7.1] - 2026-11-01

A fix for Versatile Thermostat's auto start/stop (#74). No stored data is migrated.

### Fixed

- **A Versatile Thermostat turned off by its auto start/stop gets its slots again** (#74). Before,
  Chauffage left it alone like a thermostat turned off by hand. The thermostat then missed the
  next comfort slot and never started again. A thermostat turned off by hand is still left alone.

### Upgrading

Update from HACS, then restart Home Assistant.

## [0.8.0-beta.2] - 2026-11-01

The second beta of the **Chauffage panel** and of a **device per scheduled thermostat** (#57),
after a review of every screen and of the code. The panel's lists, the schedule tabs and the
links between Home Assistant and the panel change the most. **You can upgrade from 0.7 or from
0.8.0-beta.1 directly**: the stored data keeps the format of 0.7.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

- **Upgrading from 0.7 renames the entities of a thermostat that has a device of its own.** They
  move to the scheduled thermostat's device, named after the thermostat: for example *Vanne salon
  Override* becomes *Salon Override*. Their ids do not change, so dashboards and automations keep
  working. Rename an entity in Home Assistant if you prefer its former name.
- **An automation that tests `source == "card"` no longer sees the changes made in the panel.**
  The `source` of `chauffage_override_started` and `chauffage_schedule_activated`, and the
  `reason` of `chauffage_override_ended`, are now `panel` for them.

### Added

- **Every user who may control a thermostat can change its override and pause it**, from the
  cards and the more-info dialog, not only administrators. It is the same as with the thermostat's
  knob and its *Control* switch. A read-only user still cannot.
- **An override on a thermostat that is turned off says so.** The card and the more-info dialog
  warn that Chauffage applies the override once the thermostat is turned back on.
- **You can change a schedule's icon from its ⋮ menu.** *Change the icon…* opens the settings of
  the schedule's switch, where Home Assistant sets the name and the icon of every entity.
- **You can take *Chauffage* out of the sidebar** (#57). Turn off the option *Show Chauffage in
  the sidebar*, in Settings → Devices & services → Chauffage → *Configure*. You still open the
  Chauffage panel from the cards, or from the *Visit* button of a scheduled thermostat's device.

### Changed

- **From a thermostat's more-info dialog, *Edit its week* leads to its week in the active
  schedule.** The link replaces *Open in Chauffage*. It opens the thermostat's page scrolled to that
  week, instead of the top of the page. A tap on the week shown in the dialog does the
  same. The links to the thermostat's entities and device are gone from the dialog: the device's
  page lists them.
- **A paused thermostat goes back to Chauffage with *Resume control*** (*Piloter*), the name of
  its switch. *Resume the schedule* now only ends an override.
- **The schedule card's legend says where to set the presets.** For administrators, it ends with
  *Set the presets*, which opens the panel. The three links at the top of the card are gone. A
  button with Chauffage's icon, at the top right of the card, opens the panel.
- **The panel's *Thermostats* and *Schedules* tabs list their items as the integration's page
  does.** Each list is a card of its own, and the whole row opens the item's page, its chevron
  included. Only a paused thermostat has a badge. A thermostat's ⋮ pauses it or forgets it. A
  schedule's ⋮ activates, renames, moves or deletes it. *+ New schedule* also creates a copy of
  another schedule, checks the name, then opens the new schedule's page. The *Thermostats* tab
  ends with a link to the integration's page, instead of the *Chauffage* device.
- **Each page of the panel has its ⋮ next to its title.** A schedule's page no longer shows a lone
  tab, which offered to move the schedule. A thermostat's page can now forget the thermostat.
- **A thermostat's page has one save bar for all its weeks**, at the bottom of the window. It
  names the weeks not saved yet.
- **A week is copied from a ⋮ menu**, on the card and on a thermostat's page, not from a list that
  acts as soon as you pick an option.
- **Many schedules fit the card.** Each schedule tab is as wide as its name, within limits, and the
  tabs scroll sideways. A fade on a side says that more schedules are hidden there, and with a
  mouse an arrow over it scrolls to them. The *+* stays in place, and the card opens on the active
  schedule's tab, however far it is. With many schedules on a phone, a tab used to show only the
  first letter of its name.
- **A new schedule card shows all its thermostats at first.** The *Add card* dialog now writes
  `show: all`. Your existing cards do not change.
- **The card's override editor follows the order of the more-info block**: the end, the value,
  the durations, then *Resume the schedule*.
- **No link leads to an entity any more.** A schedule's ⋮ on the card opens its page in the
  panel, instead of the history of its switch. The active schedule's name shows its weeks, or its
  page for an administrator.
- **One word for each thing**: an *override*, not a "temporary setpoint"; the *default* of a
  preset, not "Automatic" or "Auto", which is Home Assistant's HVAC mode. In French, a *créneau*,
  not a "plage".
- **The integration's texts say the same thing in the same words.** The `clear_override`
  service is now *End an override*. The override duration option says it applies to every
  override. An error on a paused thermostat says to click *Resume control*.
- **The logbook names the panel**, writes temperatures as your language does (21,5 °C in French,
  21 °C rather than 21.0 °C), always names the day an override ends, and says "schedule
  activated: Away".
- **The panel's welcome says what Chauffage does in one sentence.**
- A dashboard card ignores the options that the panel sets for its own pages, for example
  `week_only`. The README never documented them.

### Fixed

- **Saving a card no longer schedules thermostats you did not choose.** A card can show a
  thermostat that Chauffage does not schedule yet: the card now says so, and dims its week.
  Editing its week schedules it, but saving the week of another thermostat no longer does. A
  card can no longer schedule a thermostat that does not exist in Home Assistant.
- **Saving the activation rules keeps a schedule you chose by hand** when what the rules give did
  not change, as the README says. Saving used to activate the rules' schedule every time.
- **Scrolling the card with a finger no longer moves a slot** (#67). A mostly vertical swipe
  scrolls the page, even when it starts on a slot's boundary. Moving a time by touch needs a few
  pixels sideways first.
- **A thermostat's page keeps the weeks not saved yet.** Leaving the page asks first: stay, leave
  without saving, or save and leave. Closing or reloading the browser's page asks too. Switching
  *Group days* or *History*, or a schedule created elsewhere, no longer drops them.
- **Deleting or disabling the integration removes the *Chauffage* panel from the sidebar.** The
  panel used to stay, and opened on an empty page. A card now says that the integration is not
  set up, instead of showing "…" forever. Once the integration is set up again, the card draws its
  weeks, with no page reload.
- **The panel works with the keyboard.** An update of Home Assistant no longer takes the focus
  away, and the rows of the lists open with Enter or Space. A ⋮ pressed again closes its menu.
- **A pause or a resume refused by the integration says why** on the thermostat's page.
- **A visit to the panel no longer changes the more-info dialog.** The dialog keeps the language,
  the step and the grouping of days of the dashboard cards.
- **A thermostat's device keeps its name from one restart to the next**, even when the
  thermostat's state is not there yet at start. A thermostat no longer scheduled at start, for
  example after a backup is restored, loses its device.
- **The menu *Copy the week of … to…* stays in the window.** It opens on the side of its button
  with more room, no taller than that room.
- **A *Chauffage* link no longer shows to a user who is not an administrator.** The panel is
  for administrators only, so the link led nowhere.
- **With the history shown, a slot's popover says what the slot measured.** A phone shows no
  tooltip, so this text was out of reach on a phone.
- **On a phone, the *+* of the schedule tabs stays on the card**, the active schedule keeps its
  dot, and the hours of the time axis stay on one line.
- **A thermostat's page no longer moves while it loads**, so a tap lands where you aimed.
- **Texts that pointed to the card's former views now point to the panel's tabs.**
- **The README says where the logbook shows the overrides**: in *Activity* without a filter, not
  in the logbook filtered on the thermostat, where Home Assistant does not show them.

## [0.8.0-beta.1] - 2026-10-31

The first beta of the **Chauffage panel** and of a **device per scheduled thermostat** (#57). This
beta gathers 0.8.0-alpha.1 to 0.8.0-alpha.4, below. It also holds everything in 0.7.0, for
example the time fields in your profile's format. **You can upgrade from 0.7 directly**: the
stored data keeps the format of 0.7.

### Highlights

- **The Chauffage panel**, in the sidebar, for administrators. The panel holds the thermostats,
  the schedules and their activation rules, and the presets. Each thermostat and each schedule
  has a page of its own.
- **A device per scheduled thermostat.** The device holds the thermostat's Chauffage entities.
  Its *Visit* button opens the thermostat's page in the panel.
- **The schedule card keeps only the weeks.** The *Presets*, *Rules* and *Thermostats* views
  moved to the panel.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.

- **Your schedules, weeks, presets, overrides and rules stay as they are.** The stored data of
  0.7 needs no migration. From 0.6, Chauffage migrates the stored data at start, as 0.7 does.
- **Chauffage creates the new devices at start**, and moves its entities to them.
- **The entities keep their ids**, so your dashboards and automations that use them keep working.
- **An automation that targets the thermostat's device no longer finds Chauffage's entities.**
  Target the scheduled thermostat's device, or the entities, instead.
- **An entity of a thermostat without a device of its own is named after the new device**, for
  example *Living room Control* instead of *Living room control*. Rename the entity in Home
  Assistant if you prefer the former name.

## [0.8.0-alpha.4] - 2026-10-29

A cleaner upgrade from 0.7: Chauffage keeps only its own devices (#57).

### Fixed

- **A renamed thermostat no longer leaves its former device behind.** Chauffage keeps only its
  own devices when it starts.
- **Upgrading from 0.7 cleans the thermostat's own device.** On an installation that ran 0.7 on
  Home Assistant before 2025.8, Chauffage stayed listed among the integrations of each
  thermostat's device. From Home Assistant 2026.8, that became a duplicate device of the
  thermostat, owned by Chauffage. Both go.

### Upgrading

Upgrading from 0.7 changes no stored data. The entities keep their ids, their names and their
settings. An entity of a thermostat without a device of its own is now named after the new
device, for example *Living room Control* instead of *Living room control*: rename it in Home
Assistant if you prefer the former name.

## [0.8.0-alpha.3] - 2026-10-29

Copy and paste between the weeks of a thermostat's page, and its presets side by side (#57).

### Changed

- **A thermostat's page shows its presets side by side**, one item per preset: its name, its value
  on this thermostat and where the value comes from. The table of a single row is gone.

### Fixed

- **A day copied in one week can be pasted in another week** of a thermostat's page in the
  Chauffage panel, or of another card. *Paste* stayed greyed out in a week drawn before the copy.
- **A new copy replaces the one before it**, and only the day copied last stands out as copied,
  in every week.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
No stored data is migrated.

## [0.8.0-alpha.2] - 2026-10-29

A second alpha of the Chauffage panel (#57): it welcomes a new user, and a thermostat's page gets
back the *History* switch.

### Added

- **The panel welcomes a new user.** Before the first thermostat, the *Thermostats* tab says what
  Chauffage does in three steps, and lists every thermostat of Home Assistant to tick. Nothing is
  ticked at first: a thermostat scheduled is controlled at once. *Schedule* schedules the
  thermostats ticked, all at once. Then the tab says what to do next, until you close it.
- **Without any thermostat in Home Assistant**, the welcome says so and leads to Settings →
  Devices & services.
- **Before the first thermostat, the *Schedules* and *Presets* tabs say so**, with a link to the
  *Thermostats* tab.

### Changed

- **The *Thermostats* tab comes first**, and `/chauffage` opens it.

### Fixed

- **A thermostat's page has the *History* switch again**, beside *Group days*. With a history
  turned on in a card, the page showed the history with no way to turn it off, and the days could
  not be grouped any more.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
No stored data is migrated.

## [0.8.0-alpha.1] - 2026-10-28

A first alpha of the **Chauffage panel** and of a **device per scheduled thermostat** (#57). An
alpha is for trying the new version on an installation you watch: the panel's pages and their
layout may still change before the beta.

### Added

- **The Chauffage panel**, in the sidebar, for administrators. It holds what you set up: the
  schedules and their activation rules, the thermostats, the presets. Each schedule and each
  thermostat has a page of its own, with its own address, for example
  `/chauffage/thermostats/climate.living_room`.
- **A thermostat's page** shows the thermostat, whether Chauffage controls it (*Controlled* or
  *Paused*), the cards that show it and its devices. Its presets serve as the legend of its
  weeks, one week for each schedule. *Copy to…* copies a week to another schedule: the target
  week asks to be saved, never the source.
- **A schedule's page** shows every thermostat's week in this schedule.
- **The *Thermostats* page** lists every scheduled thermostat and the dashboard cards that show
  it. From there, you pause a thermostat, forget it, or schedule another one.
- **A device per scheduled thermostat**, named after the thermostat, with the model *Scheduled
  thermostat*. It holds the thermostat's *Control*, *Override* and *Planned preset* entities, in
  the thermostat's area. When the thermostat has a device of its own, Chauffage's device is
  connected via it. Its *Visit* button opens the thermostat's page in the panel.

### Changed

- **The schedule card no longer has the *Presets*, *Rules* and *Thermostats* views.** They moved
  to the panel. The card keeps the weeks, and shows administrators three links to the panel's
  pages.
- **The thermostat's more-info dialog links to its page in the panel** (*Open in Chauffage*). The
  link closes the dialog first.
- Chauffage's entities of a thermostat move from the thermostat's own device to the scheduled
  thermostat's device. A thermostat without a device of its own now has one too.
- No more deprecation warning about `via_device` on Home Assistant 2026.10.

### Upgrading

Update from HACS, with beta versions enabled, then restart Home Assistant and reload the page.
No stored data is migrated: your schedules, weeks, presets and overrides stay as they are.

- **The entities keep their ids**, so your dashboards and automations that use them keep working.
  But they leave the thermostat's device: an automation that targets the **thermostat's device**
  no longer finds them. Target the scheduled thermostat's device, or the entities, instead.
- **The card's views moved to the Chauffage panel.** Open *Chauffage* in the sidebar to set the
  presets, the rules and the thermostats.
- Each scheduled thermostat now appears twice in the devices of its area: the thermostat's own
  device, and the scheduled thermostat's device.

## [0.7.0] - 2026-10-31

**Identical days on one row, a calendar of schedules, what Chauffage does to the thermostats and
why, and time fields in your profile's format.** This release gathers 0.7.0-beta.1 to
0.7.0-beta.6, below. Nothing changed since 0.7.0-beta.6. **Migrates stored data**
automatically (version 6, in 0.7.0-beta.2). Home Assistant 2025.1 or later.

### Highlights

- **Identical days share a row** in the cards, for example *Mon–Fri* (#11). Editing the row
  edits each of its days.
- **A calendar can pick the active schedule.** Name the events of a Home Assistant calendar
  after your schedules, and add a rule that reads the calendar.
- **The logbook says what Chauffage did to a thermostat, and why** (#49). The log and the
  diagnostics say it too.
- **Battery valves no longer create overrides by themselves.** A valve that applies a setpoint
  late is no longer taken for a change made by hand.
- **The time fields follow your profile's time format** (#63). You type a time the way you write
  it, for example "1225" or "12h25".
- **The card shows "Configuration error" after a restart?** Reload the page. The README
  explains why, under *Troubleshooting* (#59).

### Upgrading

- From 0.6.x or a 0.7.0 beta: update from HACS, restart Home Assistant, then reload the browser
  page.
- Chauffage migrates the stored data at start. Your schedules, presets, overrides and rules are
  kept.
- To pick the schedule from a calendar, import the blueprint (README, *Activation rules*).

## [0.7.0-beta.6] - 2026-10-31

Fixes to the time fields of 0.7.0-beta.5.

### Fixed

- **The time fields are narrower**, so the close button of a slot's popover stays on the same
  row as the times. Each field is as wide as the times of your profile's format.
- **On a 12 h clock, 12 typed without AM or PM is noon.** Before, "1230" typed in a morning
  field gave 12:30 AM, just after midnight.
- **↑ on AM or PM moves the end of an override 12 hours later.** Before, the end moved 12 hours
  earlier.
- **↑ and ↓ move the hours in every language.** Before, in a language that writes "08.30", for
  example Finnish, the arrow keys always moved the minutes.

### Upgrading

Nothing to do: update from HACS (beta versions enabled), restart Home Assistant and reload the
page. No stored data is migrated.

## [0.7.0-beta.5] - 2026-10-31

The time fields of the card follow the time format of your profile, and you type a time as
digits.

### Fixed

- **The time fields follow the time format of your profile** (#63). Before, the fields of a
  slot and of an override's end followed the language of your browser. An English browser
  showed "8:30 AM" even if your profile says 24 hours.

### Changed

- **You type a time the way you write it.** For example, "1225", "12:25" and "12h25" all give
  12:25, and "7" gives 7:00. On a 12 h clock, add "p" for PM, or type "19" for 7 PM. Without AM
  or PM, the time keeps the period the field had. Chauffage applies the time when you press
  Enter or leave the field, and shows it again in your format.
- **The small arrows of a time field** move the time by the step of the card, 15 minutes by
  default. With the keyboard, ↑ and ↓ move the hours by an hour, the minutes by the step, and
  AM or PM by 12 hours.
- **The end of an override can be any minute**, for example 12:07. It still ends at least
  15 minutes from now. The arrows move the end by as much, so an end moved before now stays
  15 minutes from now instead of jumping to tomorrow.

### Upgrading

Nothing to do: update from HACS (beta versions enabled), restart Home Assistant and reload the
page. No stored data is migrated.

## [0.7.0-beta.4] - 2026-10-28

More width for the bars of the weeks when the card is narrow, for example in a column of a
dashboard.

### Changed

- **The bars of the weeks get more width** (#11). With several thermostats, the name of the days
  now sits above their rows, unless the card is wide (700 px or more). The card picks its layout
  from its own width, not from the width of the screen. A card in a column of a dashboard
  therefore gets the compact layout on a computer too.
- A row of the whole week is named *Mon–Sun* instead of *Every day*, so the column of the days
  stays narrow. The menus still say *Every day*.

### Upgrading

Nothing to do: update from HACS (beta versions enabled), restart Home Assistant and reload the
page. No stored data is migrated.

## [0.7.0-beta.3] - 2026-10-28

What Chauffage does to the thermostats, and why, in the logbook, the log and diagnostics; no
more deprecation warning on Home Assistant 2026.10.

### Added

- **What Chauffage does to the thermostats, and why** (#49), documented in the README
  (*Troubleshooting*): the logbook tells an override starting (from the thermostat, the card, a
  service) and ending (expired, back to the schedule on the thermostat, removed, paused…), and
  a schedule activated (and by what), with who did it; every command sent to a thermostat is logged at INFO with
  its reason, as are overrides and changes seen on a thermostat; a diagnostics download holds the
  stored data and the scheduled thermostats as they are now.
- `chauffage_schedule_activated` has an `entity_id`: the active-schedule select. The events
  carry the context of what caused them (the user who changed the thermostat, called the
  service, used the card or picked the schedule).

### Fixed

- **No more deprecation warning at start on Home Assistant 2026.10.** Finding the *Chauffage*
  device (which the card opens) used a lookup Home Assistant 2026.10 deprecates and will remove
  in 2027.8; it now uses the new one, and the old one on older Home Assistant versions.

### Upgrading

Nothing to do: update from HACS (beta versions enabled) and restart Home Assistant. No stored
data is migrated.

## [0.7.0-beta.2] - 2026-10-28

Setpoints applied late by battery valves are no longer overrides, and a calendar of schedules.
**Migrates stored data** (version 6).

### Added

- **A calendar of schedules**, documented in the README (*Activation rules*): a Home Assistant
  calendar (*Local Calendar*, Google, CalDAV…) whose events are named after schedules, read by
  one rule. For events that overlap (an evening *Away* inside a week of *Holidays*), the
  blueprint `blueprints/automation/chauffage/calendar_schedule.yaml` writes the schedule of the
  event that started last into a text helper read by a rule; titles that name no schedule are
  ignored, and the schedule changes at the second an event starts or ends.

### Fixed

- **A setpoint a battery valve applies late is no longer an override.** A valve asleep could
  apply the slot's setpoint an hour or more after it was sent, once the next slot had started:
  the integration took it for a change made on the valve and created an override nobody made.
  The commands a thermostat has not taken yet are now remembered (for a day, across restarts):
  one applied late is not an override and does not end one, the thermostat is set back to its
  override or slot, and the next slot is sent even when the valve seems to have it already.
  Turning a valve, on the device, to a value it has not taken yet makes no override (a change in
  Home Assistant always does). **Migrates stored data** (version 6), nothing to do.

### Upgrading

Nothing to do: update from HACS (beta versions enabled) and restart Home Assistant. The stored
data is migrated at start (version 6: an empty list of commands not taken yet); schedules,
presets, overrides and rules are kept. To use the calendar, import the blueprint (README,
*Activation rules*).

## [0.7.0-beta.1] - 2026-10-26

Identical days on one row ([#11](https://github.com/armellarcier/ha-chauffage/issues/11)).
**Does not migrate stored data.**

### Added

- **Identical days share a row** in the schedule card (*Mon–Fri*, *Sat, Sun*, *Every day*), and
  editing the row edits each of its days: moving a time, adding, changing or deleting a slot,
  pasting. With several thermostats shown, a row holds the days identical for each of them. The
  *Group days* button shows each day on its own row, to make one day different; *Copy to…* makes
  days identical, and they join one row. The history still shows each day (grouping the days
  hides it). The week of the thermostat card and of the more-info dialog is grouped the same
  way. `group_days: false` (YAML) shows each day by default.

### Upgrading

Nothing to do: update from HACS (beta versions enabled), restart Home Assistant, then reload the
page. Schedules whose days are identical are grouped at once; nothing changes in the stored
weeks, the services or the entities.

## [0.6.0] - 2026-10-26

**Overrides set and changed from the card, scheduled thermostats, ha-chauffage in Home Assistant
itself, and a thermostat card**: it gathers 0.6.0-beta.1 to 0.6.0-beta.6, below, with no change
since 0.6.0-beta.6. **Migrates stored data** automatically (version 5, in 0.6.0-beta.3: the
weeks, values of the presets and learned temperatures of each thermostat kept together; nothing
changes for the thermostats). Home Assistant 2025.1 or later.

### Upgrading

- From 0.5.x or a 0.6.0 beta: update from HACS, restart Home Assistant, then reload the browser
  page. The stored data is migrated by itself; overrides in progress are kept.
- The *Planned preset* sensors (formerly *Schedule*), disabled by default until now, are enabled
  once (Home Assistant reloads the integration 30 s after starting); one you disabled yourself
  stays disabled.
- Picking the slot's preset by hand during an override now **resumes the schedule**. To keep a
  preset past the next slots, change the override's value in the card, the thermostat's
  more-info dialog or with `chauffage.set_override`, then extend it.
- Automations calling `chauffage.set_override` with a Chauffage preset (`eco`, `comfort`…) now
  get what that preset means on the thermostat, as the schedule does, instead of the climate
  preset of that name sent as is.
- Control switches made before keep their Assist exposure (not exposed); expose them in Settings
  → Voice assistants → Expose to pause a room by voice.

## [0.6.0-beta.6] - 2026-10-25

A rework of the cards ([#39](https://github.com/armellarcier/ha-chauffage/issues/39)): a card per
thermostat for your own dashboards, a clearer *Presets* view, everything a card names opens in
Home Assistant, and phones. **Does not migrate stored data.**

### Added

- A **thermostat card**, `custom:chauffage-thermostat-card` (*Scheduled thermostat* in *Add
  card*, suggested for a thermostat): one thermostat, to place in your own dashboards. The
  measured temperature, what it does now (preset and setpoint, or the temporary setpoint), why and
  until when ("Follows the schedule: Eco until 17:30, then Comfort"), today with the current
  time, a temporary setpoint to set or change, the week, *Pause* or *Resume*. Visual editor
  (thermostat, name). It is the block of the thermostat's more-info dialog under a header.
- **The thermostat's more-info dialog** gets the same foot as the card: its *Control*, *Override*
  and *Planned preset* entities and its device open from it, and *Pause*, or *Resume* in its
  place (admins).
- **Everything a card names opens in Home Assistant**: the thermostats (chips, rows, menus,
  notices, *Presets* and *Thermostats* views), a schedule's switch (its `⋮` menu, the thermostat
  card), the active-schedule select, each thermostat's *Control*, *Override* and *Planned preset*
  entities, the thermostat's device and the *Chauffage* device (admins: settings pages).
- Unsaved edits of the weeks show a bar with *Cancel* and *Save*, kept at the bottom of the window
  while scrolling.

### Changed

- **Presets view**: one line says what a preset is; a preset's header holds its name, color and
  default temperature, changed in one popover, with *Delete…* as a button of its own; each cell
  gives the temperature and says what it is ("its *Comfort* preset", "set here", "default", "?"
  until the thermostat's own preset has been used), instead of symbols and a key; *+ Add a
  preset* under the table; a cell's popover links to the thermostat's device, where its own
  presets are set; the names stay in place when the table scrolls on a phone.
- The views are tabs across the top of the card, easier to hit with a finger.
- The chips name the thermostats, with a mark when one is paused, off or on a temporary setpoint
  (no temperature: they no longer wrap or move when it changes), and a button, big enough for a
  finger, opening the thermostat.
- The row menu (⋮) holds the day's actions and a temporary setpoint on today; pausing is in the
  *Thermostats* view. It opens upwards when there is no room below.
- On a phone, with several thermostats, the day's name is above its rows and the scale shows
  every 6 hours: the bars get the width. The hint speaks of tapping on a touch screen.
- A slot too short for its time or name no longer shows a piece of it (`06:`).
- French texts: *thermostat* instead of *vanne*; *Tous* instead of *Toutes*.

### Fixed

- Opening a menu, a slot or another view no longer scrolls the page back to the top: the cards
  draw their content into the same frame instead of a new one, which had no height for a moment.
- The end time of a temporary setpoint can be typed again: the field kept losing the focus at each
  digit (the end was sent, and the redraw replaced the field); it is now sent on leaving the field or
  with Enter, in the card, the thermostat's more-info dialog and the thermostat card.
- A thermostat listed twice in the card's configuration is shown once.
- No more file access on the event loop when the integration loads the card (it ships with the
  integration, so it is no longer checked for).
- On the days the clocks change, overrides are drawn at their time of day again, not one hour
  off, and the end dragged or typed is the time chosen, even in the hour played twice or skipped
  (#43).

### Upgrading

Nothing to do: update, restart Home Assistant (the integration tells the cards the ids of its
entities), then reload the page.

## [0.6.0-beta.5] - 2026-10-24

What ha-chauffage knows is shown in Home Assistant itself, to see and use it in dashboards,
automations, scripts and by voice without the card
([#31](https://github.com/armellarcier/ha-chauffage/issues/31)). **Does not migrate stored
data**; Home Assistant reloads the integration once after the upgrade (see *Upgrading*). A card
left open during an update now asks to reload the page.

### Added

- A **switch per schedule** on the *Chauffage* device (`switch.chauffage_schedule_<id>`, *Holidays
  schedule* / *Planning Vacances*): on for the active schedule, turning one on activates it; the
  active one is not turned off, another one is turned on. The card shows on a schedule's tab the
  icon chosen for its switch in Home Assistant.
- Per thermostat, an **Override** binary sensor, enabled: on while it has an override, with its
  kind, value, preset and end.
- The **Planned preset** sensor's `temperatures` attribute: each preset's temperature on this
  thermostat.
- The active-schedule select's `rules_choice` attribute: the schedule the activation rules give.
- Events `chauffage_override_started`, `chauffage_override_ended`, `chauffage_schedule_activated`,
  saying where they came from.
- Services with a response for scripts: `chauffage.get_schedules`, `chauffage.get_week`.

### Changed

- The **Schedule** sensor is now **Planned preset** (dashboards show the new name), enabled by
  default; its entity id does not change.
- The **Control** switch is a plain entity, no longer a setting: it is among the device's main
  triggers, conditions and actions in the automation editor, and new ones are exposed to Assist.

### Fixed

- A page left open while ha-chauffage is updated no longer keeps the former card: Home
  Assistant's frontend reconnects without reloading the page, so the card now compares its
  version with the integration's and asks to reload the page, with a button
  ([#36](https://github.com/armellarcier/ha-chauffage/issues/36)). The same message shows when
  an older copy of the card is loaded first by a Lovelace resource: remove that resource. Works
  from the next update on: reload the page once after installing this one.

### Upgrading

- The planned preset sensors, disabled by default until now, are enabled once (Home Assistant
  reloads the integration 30 s after starting); one you disabled yourself stays disabled.
- Control switches made before keep their Assist exposure (not exposed); expose them in Settings
  → Voice assistants → Expose if you want to pause a room by voice.

## [0.6.0-beta.4] - 2026-10-24

Overrides keep their preset's name, the more-info block says until when the planned preset
really lasts, and the card shows the preset temperatures the integration compares setpoints with.
**Does not migrate stored data.** Restart Home Assistant after updating (the card and the
integration change together); see *Upgrading* for automations calling `chauffage.set_override`.

### Changed

- The temperature of a thermostat's own preset shown by the card (legend, *Presets* view) is
  computed by the integration, the same it compares a manual setpoint with to end an override
  ([#22](https://github.com/armellarcier/ha-chauffage/issues/22)). Nothing changes for users;
  restart Home Assistant after updating, as for every release.
- An override set to a preset, from the card, the more-info dialog or `chauffage.set_override`,
  shows that preset's name on every kind of thermostat: *Comfort* stays *Comfort*, not *20 °C*, on
  a thermostat without presets, and an override at 21 °C no longer highlights *Boost* because
  *Boost* is 21 °C there ([#23](https://github.com/armellarcier/ha-chauffage/issues/23)).
  The preset of `chauffage.set_override` is a Chauffage preset, set to what it means on the
  thermostat (as in the card); another value is still one of the thermostat's own presets.
  Overrides in progress are kept (they show their value, as before).

### Fixed

- The more-info block says until when the planned preset really lasts and what comes next, as
  the schedule sensor does: "Eco until 06:30 (tomorrow), then Comfort" instead of "Eco until
  midnight", and never "Eco until 17:30, then Eco"
  ([#24](https://github.com/armellarcier/ha-chauffage/issues/24)). The integration computes it
  and sends it to the cards.
- A double click on a slot always adds a slot: its preset differs from the next slot's, so it no
  longer merges with it and only moves its start (#25).

### Upgrading

- Automations calling `chauffage.set_override` with `preset: eco` (`comfort`, `boost`, `frost`, or
  any Chauffage preset) now get what that preset means on the thermostat, as the schedule does:
  its value set by hand in *Presets*, or its temperature on a thermostat without presets.
  Before, the climate preset of that name was sent as is.

## [0.6.0-beta.3] - 2026-10-24

**Scheduled thermostats**, first part ([#27](https://github.com/armellarcier/ha-chauffage/issues/27)).
**Migrates stored data** (version 5): the weeks, values of the presets and learned temperatures
of each thermostat are kept together. Nothing to do when upgrading; nothing changes for the
thermostats. A thermostat removed from the card earlier, of which only values of the presets were
left, keeps them and is still not scheduled, until it gets weeks again. A scheduled thermostat
gets a week in every schedule: eco all week in those it had none in, what the card showed.

### Added

- A thermostat can be **paused**: Chauffage keeps its weeks but no longer controls it, until it is
  resumed (realigned at once). A *Control* switch per thermostat, in the settings of its
  device page, pauses and resumes it, from an automation too. No override can be set on a paused
  thermostat; its sensors are unavailable. The card shows a paused thermostat (on its chip, a
  notice with *Resume*, its rows dimmed) and pauses or resumes it from a row's menu; its weeks
  stay editable. The more-info block says it is paused.
- A *Thermostats* view in the card: every thermostat Chauffage schedules, paused or not, and the
  ones no longer in this card, to pause, resume or **forget** (after a confirmation): a forgotten
  thermostat's data is dropped and it is no longer controlled. A thermostat this card shows cannot be
  forgotten from it. The card editor says when a thermostat removed from the card is still
  scheduled, and where to pause or forget it.
- A **repair** (Settings → Repairs) proposes to forget a scheduled thermostat whose entity is gone
  from Home Assistant, or to keep it; it closes by itself when an entity is made again with that id.
- A thermostat **renamed** in Home Assistant (its entity id) keeps its schedule, override and
  entities. A card whose configuration still holds the former id shows a notice with the new
  one, and the card editor offers to use it.

- Saving the weeks only sends the thermostats changed, each against its own revision: two cards
  (or two people) editing different thermostats no longer refuse each other's save.

### Fixed

- Reloading the integration after Home Assistant has started no longer logs "Unable to remove
  unknown job listener".
- The cards open in the browser keep receiving the integration's data after it is reloaded
  (options changed): they no longer need the page to be reloaded.

### Changed

- Saving the weeks no longer unschedules the thermostats a card does not send: a thermostat
  removed from a card, or shown by another card, keeps its schedule (#27). Stopping it is done
  by pausing or forgetting it.
- A scheduled thermostat has a week in every schedule (eco all week where none was saved, as the
  card showed it): activating a schedule it had no week in now controls it, instead of leaving it
  as it was. Deleting a schedule no longer unschedules a thermostat whose only week it held.

## [0.6.0-beta.2] - 2026-10-22

**A temporary setpoint set from the card**, and what follows an override shown
([#19](https://github.com/armellarcier/ha-chauffage/issues/19)). Does not migrate stored data.

### Added

- A temporary setpoint can be **set from the card** (the menu of today's row, *Temporary
  setpoint…*) and from the thermostat's more-info dialog, with no override yet: a preset or a
  temperature, for the override duration. That is the way to keep the current preset past the
  next slots (#19).
- The override popover and the more-info dialog say what the thermostat goes back to at the
  override's end: "then Eco (schedule)".

### Changed

- On a thermostat driven by temperatures, editing the temperature of the preset it is on (a
  VTherm preset picked by hand) is no longer an override, as when the slot expects a preset.

## [0.6.0-beta.1] - 2026-10-22

**Overrides: back to the schedule by hand, and their value changed from the card**
([#19](https://github.com/armellarcier/ha-chauffage/issues/19)). Does not migrate stored data;
overrides in progress are kept.

### Added

- The override's **value** can be changed in the card's override popover and in the
  thermostat's more-info dialog: one of the presets, or a temperature, until the same end. The
  thermostat follows. This is the way to keep the current preset past the next slots (#19).

### Fixed

- Going back to the slot's preset on the thermostat during an override no longer creates an
  override to that same preset ("Comfort in Comfort"): it ends the override and the thermostat
  follows its schedule again (#19). Turning the thermostat's knob back to what the slot gives
  also ends it, on every kind of thermostat: the slot's temperature, or the temperature of the
  slot's preset on this thermostat (the thermostat then gets its preset back). The override
  was kept, showing the old setpoint and holding back the next slots until its end.
- Changing an override's value through the websocket API (`chauffage/override/set`) now sets
  the thermostat to it, or answers `thermostat_failed`; it was only recorded.

### Upgrading

- Picking the slot's preset by hand during an override now **resumes the schedule**. To keep
  that preset past the next slots, change the override's value in the card's override popover
  or the thermostat's more-info dialog (or use the `chauffage.set_override` service), then
  extend it.

## [0.5.1] - 2026-10-21

**A visual editor for the card**, and a better place in the *Add card* dialog. Does not migrate
stored data. Home Assistant 2025.1 or later.

### Added

- The card has a **visual editor** (dashboard → Edit card), laid out like Home Assistant's own
  cards: the thermostats (reordered by dragging), an optional name for each one (from Home
  Assistant 2025.11, HA's name field: text, or pieces such as the area and the device), showing
  them all at first, and the time step, without writing YAML. Options written in YAML that it
  does not show (such as `language`) are kept. In a sections view, the *Layout* tab can now
  resize the card (#10).
- Names made of pieces are shown as Home Assistant's own cards show them (from 2025.10).
- In the *Add card* dialog: a live preview (every thermostat, the first one shown), a link to
  the documentation, the name in the language of Home Assistant, the card suggested for a
  thermostat (*By entity* tab, Home Assistant 2026.6 or later), and a new card starts with the
  thermostats that already have a schedule (all of them before any schedule).

### Fixed

- *Rules* view: **Save** is only enabled when the rules have changed, and is disabled again
  once they are saved, so it is clear whether they are saved (#16).

### Upgrading

- From 0.5.0: update from HACS, restart HA, then reload the browser page. Cards written in YAML
  keep working as they are; `language` is still read from YAML but no longer offered in the
  visual editor.

## [0.5.0] - 2026-10-19

**History, activation rules, and a card easier to read**: it gathers 0.5.0-beta.1 (the history
of the measured temperature) and 0.5.0-beta.2 (activation rules), below, and the changes here.
**Migrates stored data** automatically (v3 → v4, in 0.5.0-beta.2: no rules yet, nothing
changes). Home Assistant 2025.1 or later.

### Added

- A slot can be **moved whole** by dragging it in the card: its start and end move together,
  its neighbors adapt. By touch, tap the slot first, then slide it.

### Changed

- **Home Assistant 2025.1 or later** (instead of 2026.9): the integration and the card are
  tested on it. The minimum now only rises when a Home Assistant API requires it; the tests run
  on it, on one version per quarter since, on the latest release and, every week, on the beta.
- *Presets* view: a cell is edited in a **popover** next to it, like a slot, instead of a form
  at the bottom of the card. The presets are shown **from the coldest to the warmest** (table,
  legend, slot popover). When "automatic" means the thermostat's own preset, it is the first
  choice of the list of its presets ("Auto (Comfort)"), instead of a separate choice that
  repeated it.
- **Today stands out** in the card, to find it at a glance among the days and thermostats: its
  whole row is tinted in the accent color, with a border on each side, thicker on the left
  ([#12](https://github.com/armellarcier/ha-chauffage/issues/12)).
- The current time is **one line across all the thermostats** of today, even from three
  thermostats on (it was broken between the bars), with a triangle at each end, like a playhead,
  with a light shadow.
- The names of the days and of the thermostats are aligned against their bars (to the right),
  and the column of the names is only as wide as the longest name shown (100 px at most, 60 px
  on a phone).
- Before Home Assistant 2025.8, the thermostat's sensors are attached to its device the way
  older versions allow it: the device also lists the Chauffage integration.

### Upgrading

- From 0.4.x or a 0.5.0 beta: update from HACS, restart HA, then reload the browser page. The
  stored data is migrated by itself; nothing else to do.

## [0.5.0-beta.2] - 2026-10-14

**Activation rules**: schedules activated by themselves
([#1](https://github.com/armellarcier/ha-chauffage/issues/1)). **Migrates stored data** (v3 → v4:
no rules yet, nothing changes).

### Added

- **Rules** view in the card (admins): an ordered list of rules, the first that applies wins, a
  default schedule otherwise (or the active schedule stays). A rule is a template and the
  schedule it activates while the template is true (read as HA's template conditions read it),
  or a template that gives the schedule itself, by its id or its name. For example, following
  the EDF Tempo color of the day: `{{ is_state('sensor.edf_tempo_color', 'red') }}` → *Away*.
  Templates are tracked by Home Assistant (the entities they read, and the time with `now()`); a
  template that fails does not apply.
- Rules are **tried as they are typed**: each one shows what its template gives now (or its
  error, or that its text is neither true nor false, or names no schedule) and whether it
  applies, updated when its entities change; the view says which schedule the saved rules give.
- A schedule chosen by hand (card, select, automation) stays until the outcome of the rules
  changes, even across a restart.
- Websocket `chauffage/rules/set` and `chauffage/rules/preview` (admins); the subscription also
  sends `rules`, `default_schedule` and `rule_results`.

### Changed

- A schedule used by the rules cannot be deleted.

### Upgrading

- Update from HACS, restart HA, then reload the browser page.

## [0.5.0-beta.1] - 2026-10-14

**History of the measured temperature**, drawn over each day of the week with the setpoint
applied. Nothing changes in the stored data.

### Added

- **History** button in the card: the temperature measured over the last 7 days, drawn over
  each day of the week (Monday shows last Monday, today until now), with the setpoint the
  thermostat actually applied (a yellow line over it); a slot's tooltip gives the temperatures
  measured and the setpoints applied during it.
  Read from Home Assistant's recorder by the integration (websocket `chauffage/history`: only
  the two temperatures, the days already read kept in memory), only while the history is shown;
  then every 5 minutes, only what is new.
- A day can be shown larger, from its row menu (or by clicking the name of the day when one
  thermostat is shown): a scale in degrees, and the time, measured temperature and setpoint
  under the mouse, or along a finger sliding on the bar on a phone.

### Upgrading

- Update from HACS, restart HA, then reload the browser page (until HA is restarted, the card
  reads HA's own history, much slower).

## [0.4.1] - 2026-10-14

**Fix: the card missing after a reload.** Nothing changes in the stored data.

### Fixed

- "Custom element doesn't exist: chauffage-programme-card" after a reload, once the card was
  in the browser cache: it was registered before HA's frontend replaced the custom element
  registry ([#2](https://github.com/armellarcier/ha-chauffage/issues/2)). Remove a Lovelace
  resource added as a workaround: an older copy it loads first wins over the card of the
  integration (#36).

### Upgrading

- From 0.4.0: update from HACS, restart HA, then reload the browser page.

## [0.4.0] - 2026-10-11

**Schedules defined by the user, one vocabulary**: it gathers 0.4.0-beta.1 (below) and this
fix. **Stored data: migrated automatically.** **Breaking** for automations: an entity id and
sensor attributes are renamed (see "Upgrading" in 0.4.0-beta.1).

### Fixed

- A schedule name being typed in the card's "+" or "⋮" menu was erased when the card redrew
  itself (every 30 s during an override), and the name field did not get the focus.

### Upgrading

- From 0.3.0: update from HACS and restart, then follow "Upgrading" in 0.4.0-beta.1
  (`select.chauffage_schedule`, `chauffage.activate_schedule`, `next_preset`…).
- From 0.4.0-beta.1: update from HACS and restart; nothing else changes.

## [0.4.0-beta.1] - 2026-10-11

**Schedules defined by the user, one vocabulary**: what were the three fixed modes are schedules
you create, name, duplicate and delete; modes are now called schedules and heating levels
presets, everywhere ([glossary](docs/glossary.md)). **Stored data: migrated automatically**
(same names, ids and contents). **Breaking**: an entity id and sensor attributes are renamed
(see "Upgrading").

### Added

- In the card, **+** opens a menu to create a schedule, empty (eco all week) or a copy of
  another one; **⋮** on the open tab opens a menu to rename it (showing its id), move it, or
  delete it after a confirmation (not the active one). Unsaved edits of the weeks are saved
  first. Admins only.
- Every schedule has a **stable id**, which does not change when it is renamed, for automations:
  service `chauffage.activate_schedule`, attribute `schedule_id` of the select entity.

### Changed

- A new installation starts with a single schedule, *Normal* (instead of three modes).
- One vocabulary: *schedule* (formerly mode), *week*, *slot*, *preset* (formerly level; French:
  *préréglage*), *override*. The card's *Levels* view is now *Presets*.
- The select entity is now **`select.chauffage_schedule`** (formerly `select.chauffage_mode`),
  named *Active schedule*.
- The **Schedule** sensors' attributes `level_name`, `next_level`, `next_level_name` are now
  `preset_name`, `next_preset`, `next_preset_name`.
- Websocket API (used by the card): `chauffage/weeks/save`, `chauffage/schedule/activate`,
  `chauffage/schedules/set`, `chauffage/presets/set`; the subscription sends `schedules`,
  `active_schedule`, `presets`, `weeks`.

### Fixed

- The thermostat's more-info block showed the active schedule's id instead of its name.
- After an update from HACS, until Home Assistant restarts, the card asks for a restart instead
  of breaking (its file is already the new one, the running integration is still the former).

### Upgrading

- Update from HACS and restart: the stored data is migrated (version 3), the select entity
  becomes `select.chauffage_schedule` (unless you gave it another id). In your automations,
  replace `select.chauffage_mode` with `select.chauffage_schedule` (or use
  `chauffage.activate_schedule` with the schedule's id), and the sensors' `next_level`,
  `level_name`, `next_level_name` attributes with `next_preset`, `preset_name`,
  `next_preset_name`.

## [0.3.0] - 2026-10-11

First stable version of the **Chauffage integration**, installed from HACS and configured from
the UI, with heating levels for any thermostat: it gathers 0.2.0-beta.1 to 0.3.0-beta.1 (below).
**Stored data: imported from the v0.1 package, or migrated from a beta.**

### Removed

- The v0.1 YAML package (`packages/chauffage/`, `www/chauffage-loader.js`) is no longer
  distributed or maintained: the integration replaces it and imports its data. The card no
  longer reads the package's sensors; without the integration, it says so.
- The release ZIP now holds `custom_components/chauffage/` (installation without HACS).

### Upgrading

- From 0.3.0-beta.1: update from HACS and restart; nothing else changes.
- From an earlier beta: see the "Upgrading" notes of 0.3.0-beta.1.
- From the v0.1 package: follow "Upgrading" in 0.2.0-beta.1 (install the integration without
  removing the package, add it, then follow the repair to remove the package).

## [0.3.0-beta.1] - 2026-10-11

**Heating levels**: ha-chauffage works with any thermostat that has a target temperature, not
only Versatile Thermostat. **Stored data: migrated automatically** (nothing changes for
existing schedules).

### Added

- Heating levels (name, color, default temperature): by default *Comfort* 20 °C, *Eco* 17 °C,
  *Boost* 21 °C, *Frost protection* 7 °C. For each thermostat, a level is its preset with the
  same name, otherwise the level's temperature (within the thermostat's limits and step).
- Levels are set in the card's *Levels* view (Schedule | Levels switch at the top, admins
  only): a table with one column per level (name, color, default temperature; add, remove — a
  level used in schedules is replaced by another one) and one row per thermostat, each cell
  saying what that thermostat does at that level (automatic, one of its presets, or its own
  temperature).
- Options: a single form with the override duration and *Use the thermostats' presets* (on by
  default; off, every thermostat is driven by temperatures).
- Preset temperatures in the legend: learned while each preset is active (no standard attribute
  gives them); read directly from Versatile Thermostat's attributes (`comfort_temp`…).
- The card shows the levels, their colors, and what they mean for the displayed thermostat.
- Manual changes on thermostats driven by temperature: any setpoint set by someone else becomes
  an override; the thermostat reaching the expected temperature does not.

### Fixed

- A thermostat turned back on, or back online after being unavailable, gets its level at once
  (it waited for the next slot, sometimes hours).
- A command a valve did not receive (Zigbee `NWK_NO_ROUTE`…) is sent again every minute until
  delivered (it waited for the next slot).
- A slot starting during a minute the scheduler missed (HA busy) or in the hour skipped by the
  change to summer time is applied late instead of never.

### Changed

- The **Schedule** sensor's state is a level id; its attributes are `level_name`, `target`,
  `next_level`, `next_level_name` and `next_start` (instead of `next_preset`).

### Upgrading

- Update from HACS and restart: the stored data is migrated (levels created with the ids of
  the former presets), schedules and thermostats behave as before. Automations reading the
  Schedule sensor's `next_preset` attribute must use `next_level`.

## [0.2.0-beta.3] - 2026-10-10

### Changed

- The safety-mode handling added in 0.2.0-beta.2 is removed: Versatile Thermostat keeps the
  requested preset during safety mode and returns to it by itself, so the usual rules are right
  (no override when it returns to the scheduled preset). With 0.2.0-beta.2, a preset or setpoint
  chosen by a user during safety mode was overwritten by the schedule; it is an override again.

## [0.2.0-beta.2] - 2026-10-10

### Fixed

- A thermostat leaving its own mode (Versatile Thermostat safety mode, after its temperature
  sensor stopped reporting) was taken for a manual change: an override was created and the
  schedule was not applied again. It now resumes its schedule (integration); the package no
  longer creates the override.

## [0.2.0-beta.1] - 2026-10-10

ha-chauffage becomes a Home Assistant integration, installed from HACS and configured from the
UI: no YAML to edit. **Stored data: imported from the package** (the package's own data is not
modified).

### Added

- `Chauffage` integration (`custom_components/chauffage`): the scheduler, data in
  `.storage/chauffage` (versioned), config flow and options flow (override duration).
- `select.chauffage_mode` to change the heating mode (replaces
  `input_select.mode_chauffage`).
- Per scheduled thermostat, **Schedule** and **Override end** sensors, disabled by default and
  attached to the thermostat's device.
- Services `chauffage.set_override` and `chauffage.clear_override`.
- The card is served by the integration and loaded on every page: no Lovelace resource and no
  `extra_module_url`. Two editors can no longer overwrite each other: a save made from an
  outdated copy is refused.
- Integration texts in English and French; tested on Home Assistant 2026.9 (minimum) and the
  latest version.

### Changed

- Changes made by the scheduler are recognized by its own context (instead of "not made by an
  automation"), which avoids mistaking a thermostat's answer for a manual change.

### Upgrading

- From the package (v0.1): install the integration from HACS **without removing the
  package**, then add it in Settings → Devices & services. Schedules, current overrides and the
  active mode are imported and the package's two automations are turned off; a repair then
  lists the files and lines to remove. Replace `input_select.mode_chauffage` with
  `select.chauffage_mode` in your automations. To go back: delete the integration and
  turn the two automations back on.

## [0.1.0] - 2026-10-10

First release. Installation: unzip `ha-chauffage-v0.1.0.zip` into the Home Assistant
configuration folder and add the `configuration.yaml` lines given in the README.

### Added

- Weekly heating schedules for Versatile Thermostat thermostats: one 7-day schedule per
  thermostat and per mode (`Normal` / `Absent` / `Vacances`), applied every minute by an
  automation; unreachable or switched-off thermostats are handled.
- `chauffage-programme-card`: visual schedule editor (several thermostats per day, drag to
  move slots, copy / paste of days and weeks, active mode switching).
- Temporary overrides: a manual setpoint or preset change lasts 2 hours, is shown on the
  schedule, can be extended or removed, then the thermostat resumes its schedule.
- Schedule and override block in the thermostat's more-info dialog.
- English and French UI following the user's Home Assistant profile (language, 12 / 24 h
  clock, number format, first day of the week).
- Stored schedules carry a schema version (`version` attribute of
  `sensor.programmes_chauffage`); the card migrates older data automatically and keeps the
  previous data (`previous` attribute).

### Upgrading

- From a pre-release installation: copy the new files and reload. The existing schedules are
  version 1, the current format: nothing is migrated.

[Unreleased]: https://github.com/armellarcier/ha-chauffage/compare/v0.8.0-beta.1...HEAD
[0.8.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.8.0-beta.1
[0.8.0-alpha.4]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.8.0-alpha.4
[0.8.0-alpha.3]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.8.0-alpha.3
[0.8.0-alpha.2]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.8.0-alpha.2
[0.8.0-alpha.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.8.0-alpha.1
[0.7.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0
[0.7.0-beta.6]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.6
[0.7.0-beta.5]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.5
[0.7.0-beta.4]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.4
[0.7.0-beta.3]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.3
[0.7.0-beta.2]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.2
[0.7.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.7.0-beta.1
[0.6.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0
[0.6.0-beta.6]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.6
[0.6.0-beta.5]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.5
[0.6.0-beta.4]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.4
[0.6.0-beta.3]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.3
[0.6.0-beta.2]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.2
[0.6.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.6.0-beta.1
[0.5.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.5.1
[0.5.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.5.0
[0.5.0-beta.2]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.5.0-beta.2
[0.5.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.5.0-beta.1
[0.4.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.4.1
[0.4.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.4.0
[0.4.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.4.0-beta.1
[0.3.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.3.0
[0.3.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.3.0-beta.1
[0.2.0-beta.3]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.2.0-beta.3
[0.2.0-beta.2]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.2.0-beta.2
[0.2.0-beta.1]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.2.0-beta.1
[0.1.0]: https://github.com/armellarcier/ha-chauffage/releases/tag/v0.1.0
