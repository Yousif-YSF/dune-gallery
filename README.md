# Dune Gallery

Dune Gallery helps you crop photos for the Huawei Watch Fit 3 before you transfer them. See where the clock might cover a face, adjust the framing for each picture and save the whole set in one go.

**[Open the editor file](Dune-Gallery.html)** · [Source](src/) · [Test notes](TESTS.txt)

## Try it in a browser

1. Download the raw `Dune-Gallery.html` file and open the saved copy in a browser. The editor works offline. The five sample scenes are ready to try.
2. Choose **Add photos** and select up to five JPEG, PNG or WebP files. Replacement starts at the selected thumbnail and wraps around.
3. Rotate or reposition each photo. **Fill** crops to the screen. **Fit** keeps the entire image with black borders. Toggle the clock preview to check the framing.
4. Choose **Save current** for one JPEG or **Save 5 photos (.zip)** for the complete set. Save your work before closing the tab. Reopening the editor loads the samples.

## What the exports do

| Export | Where to use it |
| --- | --- |
| 408 × 480 JPEGs | Extract the images on your phone and select them in the Gallery watch face in Huawei Health. The watch adds its own clock. |
| Standalone HTML gallery | Open the saved album offline. Swipe or use the arrow keys, then tap or press Z to see a prepared 2× view. |
| Lite Wearable JS source | Developers can import the files into a compatible DevEco Studio project. Building and signing a watch app are separate steps. |

The editor processes images locally. Exported albums and source archives contain the photos themselves. Keep personal exports out of the repository.

## Development

With Node.js 20 or newer, rebuild the standalone editor from the repository root.

```sh
node src/build.mjs
```

The following dependencies are only for the test suite.

```sh
npm install --no-save @napi-rs/canvas@0.1.100 jszip@3.10.1
node src/test/gallery.cjs
```

## What has been tested

Local tests cover image imports, cropping controls, gallery navigation, ZIP contents, exported dimensions and the wearable scripts. The editor rebuild matches the bundled HTML byte for byte. The tests use a simulated browser document with real image codecs.

The clock overlay is approximate. Physical watch transfer, the native share sheet and a signed wearable build still need device testing. If the crop differs on your watch, report the clock layout and phone browser using a sample image.

The five sample scenes are AI-generated and inspired by Oman. This independent project has no affiliation with Huawei.

Maintained by [TheSoul · @Yousif-YSF](https://github.com/Yousif-YSF)
