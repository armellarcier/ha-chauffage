# Layers

**English** · [Français](layers.fr.md)

A layer changes a schedule for some rooms and some hours, while a condition is true. Use a layer
when a room needs an exception and the rest of the home stays on its schedule. For example, heat
the office only while you are in it.

If you add no layer, nothing changes.

## What a layer does

A schedule holds its own layers. A layer has blocks: a preset between two times, for a thermostat
on some days. Where a layer has no block, the layer below applies, and then the schedule.

A layer applies while it is enabled and its condition is true. A layer without a condition applies
while it is enabled, so you can switch it by hand. Where layers overlap, the lowest one in the list wins: each layer overrides the layers above it. An
override stays above every layer.

## Add a layer

1. In the Chauffage panel, open the *Schedules* tab.
2. Under a schedule, click *Add a layer*. Give the layer a name.
3. Optionally write a condition, a template. The form shows whether the condition is true now.

For example, this condition follows a presence sensor:

```yaml
{{ is_state('binary_sensor.office_presence', 'on') }}
```

The switch of a layer enables or disables it. Drag a layer by its handle to change its order.

## Draw the blocks of a layer

1. On the schedule card, open a row: tap the row, or its chevron. The schedule has its own row, and
   each layer has one row.
2. Double-click where a layer has nothing to add a block. Drag the ends of a block to change its
   times.
3. Tap a block to choose its preset or to delete it. Then click *Save*.

A closed row shows the layers that apply now, over the schedule. The *All layers* chip also shows
the layers that do not apply now.
