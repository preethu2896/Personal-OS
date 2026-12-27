# Nutrition visual review

Actual local Chromium screenshots of this feature branch, backed by an ephemeral D1 database. These screenshots show truthful **empty states**, not production health information. Logging screens have no invented nutrient values. The separate automated workflow tests use disposable, labelled fixtures and never contact the production account.

- Desktop 1440×900: [first viewport](1440-viewport.png), [full page](1440-full.png), [logging dialog](1440-logging.png).
- Mobile 390×844: [first viewport](390-viewport.png), [full page](390-full.png), [logging sheet](390-logging.png).
- Small mobile 320×720: [first viewport](320-viewport.png), [full page](320-full.png), [logging sheet](320-logging.png).

Readability/overflow and form scroll/reachable save checks passed at all three widths. The logging sheet itself scrolls to optional notes/estimate declaration and Save; the close control stays accessible. Mobile device/keyboard, Safari PWA and physical cross-device nutrition verification remain pending after an approved deployment.

Reproduce: `python tests/nutrition-browser.py` for complete workflows; `python tests/nutrition-review.py` for the archived empty-state screenshots and additional partial-value/estimate/Back checks. Both create temporary local databases and fixture sessions. No production credentials are used.
