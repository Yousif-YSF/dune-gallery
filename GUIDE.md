# Dune Gallery for Watch Fit 3

Start with **Dune-Gallery.html**. Download the file, then open it locally in a current browser such as Chrome. An attachment preview may disable scripts or saving. The editor and exported viewer run offline without an account, age check, identity check or subscription.

## Put the pictures on your Fit 3

1. Choose **Add photos** and select up to five JPEG, PNG or WebP images. Start at the first thumbnail to replace all five. Otherwise replacement begins at the selected slot and wraps. Unchanged slots retain their existing pictures.
2. Select each thumbnail to rotate, fill and adjust position, or fit the entire image with black borders. Set JPEG quality for the whole album. Preview clock only approximates the safe area. Swipe or use the arrows to browse and tap to inspect a 2× view.
3. Choose **Save 5 photos (.zip)**. Extract its five 408 × 480 JPEGs into Pictures on your phone. You can also use **Save current** for one image. Share appears when the browser supports sharing a local file.
4. In Huawei Health, select your Fit 3. Open **My faces → Manage local watch faces → Gallery** or **Watch faces → More → Mine → On watch → Gallery**. Select **+**, choose the pictures, adjust the clock and confirm **Set as default**. If available, turn off **Raise to display new image** to switch by tapping.

This uses the existing Gallery face with a visible clock. Huawei documents multiple pictures on the Fit 3. Menus and photo limits may differ with firmware. The built-in face handles picture changes. Swipe and zoom belong to Dune's viewer and watch source. This route requires no custom developer registration. If your phone or service asks for age or ID verification, stop and use the local viewer.

## Keep an offline album

**Save my offline gallery (.html)** creates a standalone viewer containing all five current pictures and their detail views. Open it to browse without importing anything again. Use the arrow keys and Z or swipe horizontally and tap. The editor itself starts with the original samples whenever reopened. Save before closing. The photo ZIP, gallery and watch source each contain actual pictures. Keep exports private.

## Independent watch source

The folder `src/watch` contains the Lite Wearable JS application layer, five ordinary images and five pre-rendered close-ups. The CSS, HML and JS files use the default entry page of a fresh Huawei Lite Wearable JS (FA) template. For steps and private test requirements see `src/watch/START-HERE.txt`. The built-in face above is the easiest way to view the photos on a physical watch.

Export a new set from **Export watch app source**. With detail views enabled, tap to switch between 1× and a pre-rendered 2× crop. With detail views disabled, tapping advances. Swipe left/up for next and right/down for previous. No live pinch zoom. The separate watch app needs Huawei's template, SDK and a build. The archive contains no HAP, signing material or developer account.

Huawei lists identity verification and service approval for its Wear Engine integration. To respect the request to skip verification, this project omits direct Android-to-watch pairing. The phone workflow uses local files and Huawei Health. Huawei separately describes short-lived debug certificates for unverified developers. This does not establish eligibility for a specific Fit 3, phone or region.

## Rebuild and test

- With Node 20 or newer run `node src/build.mjs` in this folder to regenerate Dune-Gallery.html. The builder bundles the sample pictures, editor, viewer and source templates using built-in modules.
- To repeat the local tests, install test-only dependencies in a project copy with `npm install --no-save @napi-rs/canvas@0.1.100 jszip@3.10.1` and run `node src/test/gallery.cjs`. No packages are required to use either HTML file.
- `TESTS.txt` lists the checks and limitations. The five samples are original AI-generated, Oman-inspired scenes. No Photex assets, source, signing keys, licenses or application identifiers are used.

## Huawei references reviewed on 21 December 2026

- [Fit 3 display specifications](https://consumer.huawei.com/uk/wearables/watch-fit3/specs/)
- [Gallery watch face on Fit 3](https://consumer.huawei.com/uk/support/content/en-gb16016526/)
- [Wear Engine development requirements](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/dev-process-0000001051058039/)
- [Debug certificate validity](https://developer.huawei.com/consumer/en/doc/app/agc-help-debug-cert-0000002283256797/)
- [Lite Wearable simulator](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/ide-run-simulator/)
- [Testing a Lite Wearable app](https://developer.huawei.com/consumer/en/doc/harmonyos-guides-V2/run_fitnesswatch-0000001054134240-V2/)
