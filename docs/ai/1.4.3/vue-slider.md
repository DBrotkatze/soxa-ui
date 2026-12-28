# Bind independent Slider intervals in Vue

Save the `slider-intervals` example as `SliderIntervals.vue` at the project
root. Each `Slider.Item` binds a separate pair of finite endpoints. The
parent sets the scale, labels and minimum gap between adjacent thumbs.
Move the second thumb with ArrowRight. The first interval ends at 31 and
the second stays at 70 to 100. With a one-step gap, the second thumb can
reach 69.

For data-driven rendering, replace the children with an `items` prop such as
`[{ value: [0, 30] }, { value: [70, 100] }]`. Use a separate `engine` prop
instead of `items` if you already own the collection. A flat `value` on
Slider gives one continuous fill.
