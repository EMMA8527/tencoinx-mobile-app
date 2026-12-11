# TabBar

The app's five destinations, with Pay as a raised gold button in the centre.

**Provide:** the active route. The tabs are fixed: Home, Card, Pay, Assets, Market.

- `background` fill with a 1px `border` top line, above the home indicator's safe area.
- Tabs: 24pt lucide icons, with uppercase `tab` labels. Active tabs use `tabIconSelected`; inactive ones use `tabIconDefault`.
- **Pay:** a 60 disc (`size-pay`) raised 18 above the bar, ringed in `background` so it reads as cut out of the bar. In dark mode it has a `primaryLight`-to-`primary` radial fill and `shadow-pay`; in light mode it is a flat `primary` fill. The QR icon and the PAY label are `onPrimary`: the reference shows white, which is 2.0:1 on gold.
- Tab switches cross-fade in 150 ms; there's no bounce.
