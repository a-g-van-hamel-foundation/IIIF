Mirador is an interactive media viewer which lets you bring in, view, zoom in on, leaf through and compare [IIIF resources](https://iiif.io/) from institutions and repositories all across the world. The parser function `#iiif-mirador` enables instances of [Mirador v4](https://projectmirador.org/), optionally with up to six plugins, anywhere in the wiki and can be configured to suit your needs.

<img src="/extensions/IIIF/assets/screenshot-mirador-nlw-peniarth-1.png" alt="Screenshot of the Mirador viewer v4" title="Screenshot of the Mirador viewer v4 with manifest for Peniarth MS 1 from the National Library of Wales" width="100%"/>

## Usage

Here is example of a straightforward setup with just the manifest and all of the options kept at their default values:

```
{{#iiif-mirador:manifest=https://iiif.io/api/cookbook/recipe/0032-collection/manifest-01.json
}}
```
(The above should show the painting by Winslow Homer known as _The Gulf Stream_)

### Options
The parser function offers a select set of configuration options:

```
{{#iiif-mirador:
|manifest=A IIIF manifest URL is currently mandatory. If `allowurlparams` is set to true, this value is overridden by the URL query parameter 'manifest' if there happens to be one (see below).
|canvasid=The URI of the @id of the specific canvas you want to begin with, which defaults to that of the first canvas in the sequence. If `allowurlparams` is set to true, its value is overridden by the URL query parameter 'canvas'. See below for one way of exposing the canvas id in a public link. This parameter does not currently work for additional canvas windows if you have any.
|valuesep=The separator to delimit values (manifest, catalogurls, restricttolabels, restricttocanvasids). Defaults to two carets (^^).
|catalogurls=Optionally, the manifest URLs for any additional IIIF resources you wish to make available for selection by users, without pre-loading them in the viewer. Users can access this list of resources by clicking the circular button (usually blue) in the top left corner. See also valuesep.

<!-- Filter options -->
|restricttocanvasids=The ids of the canvases that should be presented. Use this if all you want to show in the Mirador viewer is a selection of one or multiple canvases. For each canvas, specify the value of `@id` or `id`, depending on the Presentation API version used. See also valuesep.
|restricttolabels=The labels of the canvases that should be presented. For each canvas, specify the value of `label`. See also valuesep. This feature is considered for removal because its usefulness is limited by the fact that labels are not guaranteed to be unique.

<!-- Mirador options for layout, style, etc. -->
|defaultview=single (default), book or gallery
|workspacetype=mosaic (default) or elastic
|windowsmaximized=true (default) or false. Whether or not canvas windows should appear in their maximized mode of presentation.
|thumbnavposition=off (default), far-bottom, far-right or automated. Represents the position of thumbnail navigation. If you choose 'automated', the navigation will be found at the bottom if screen width is below 768 (mobile) or else to the right of the canvas.
|allowwindowclose=true (default), false. Whether the user should be allowed to close the canvas window.
|allowwindowfullscreen=true (default), false. Whether the top panel should include an option to launch full-screen mode.
|hidewindowtitle=true, false (default)
|highlightallannotations=true, false (default)
|allowtopmenubutton=true (default), false
|theme=light (default) or dark
|maincolor=Hex value only. Default: #1967d2

|allowurlparams=true, false. Whether to allow the manifest id and canvas id to be set through the URL parameters `manifest` and `canvas`.
|id=HTML id. While 'id' attributes are automatically assigned to each instance of the viewer, you can also use a custom id.
}}
```

### Plugin options
Six Mirador plugins are currently available: [annotation editor](https://github.com/TETRAS-IIIF/mirador-annotation-editor), [image cropper](https://github.com/dbmdz/mirador-imagecropper), [image tools](https://github.com/ProjectMirador/mirador-image-tools), [canvas link](https://github.com/dbmdz/mirador-canvaslink), [share](https://github.com/ProjectMirador/mirador-share-plugin) and [text overlay](https://github.com/dbmdz/mirador-textoverlay) (see Special:Version for versions used). All except the text overlay plugin are disabled by default.

```
...
|annotationsenabled=true or false (default). Whether to enable the annotation editor. Documentation on using this plugin with local storage is not yet available.
|canvaslinkenabled=true or false (default). Whether or not the Canvas Link plugin should be enabled.
|pageurl=The base page URL for use with the Canvas Link plugin if enabled. This must contain a `?` for allowing URL search parameters to be appended. See below.
|imagecropperenabled=true or false (default)
|imagetoolsenabled=true or false (default).
|imagetoolsopen=true or false (default). Whether the image tools should be open by default.
|shareenabled=true or false (default). Whether to enable the share plugin.
|textoverlayenabled=true (default) or false.
}}
```

#### CanvasLink: share a link with a specific manifest and canvas
The CanvasLink plugin lets you share a link to your Mirador-using wiki page with the currently selected canvas. The share icon is found in the top right menu. When the shared link is followed, the relevant manifest and canvas appended to the URL will be automatically picked up by the viewer.

```
{{#iiif-mirador:manifest=...
|canvaslinkenabled=true
|pageurl=https:{{fullurl:{{FULLPAGENAME}}}}? or {{fullurl:{{FULLPAGENAME}}}}?
(depending on your local settings)
}}
```

It is entirely up to you whether the link should point to the current page (hence the use of `{{FULLPAGENAME}}` in this example), or perhaps to some other dedicated page with the Mirador viewer.

## Jump to a new canvas
Use the parser function `#iiif-mirador-change-canvas` if you want to add a button that makes the viewer jump a specific canvas.

```
{{#iiif-mirador-change-canvas:window=mirador-window-1
|canvas=https://www.isos.dias.ie/manuscript/RIA_MS_23_E_25/seq/010.tif
|class=btn btn-outline-dark btn-sm
|text=Show p. 8 in Mirador viewer
|scroll=false
|xywh=200,140,2500,2500
}}
```
- `window` = the id of the canvas window that should be updated. That of the first window is automatically named `mirador-window-1` and any additional one you may have added is numbered consecutively (`mirador-window-2`, etc.).
- `canvas` = the new canvas ID.
- `scroll` = if set to true, this function will attempt to scroll Mirador into view.
- `xywh` = the coordinates used for zooming in on the canvas.
- `text` = button text
- `class` = button class

## Version history
- A previous version of this parser function was found in the Mirador extension.
