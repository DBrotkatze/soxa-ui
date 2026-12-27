# Upgrade from Soxa UI 1.4.1 to 1.4.2

Update your adapter and directly installed core, setup and plugins together.
Existing Slider bindings keep their behavior. A flat array with four values
still fills the entire span between the outer thumbs. Use the SliderItem
export for your adapter or pass an `items` array for separate fills. Each
item takes a pair of finite numbers in track order.

Use a stable `trackBy` to preserve collection items across data replacements.
Replacing a nonempty collection without it rebuilds the models and can
produce a warning. Tabs, Tags and Stepper models accept string or number
keys. All numbers in serializable `initial` data must be finite.

Check that Angular MenuButton shows one trigger. In Vue, verify scoped
styles after hydration and activation when a reactive array holds item
controllers.
