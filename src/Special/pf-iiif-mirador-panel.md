Work in progress

## Interactive panel (work in progress)
In the future, this parser function will support an additional panel allowing users to interact with the viewer on the basis of a semantic query (SMW) run under the bonnet. It is currently tailored to a use case on CODECS, but work is in progress to make it more generally useful.

The user is presented with an autofilling form input, selects an item from the dropdown and that item will be the variable for one or two queries used to update Mirador viewer:
- One query updates the active windows of the Mirador workspace if it retrieves both a Manifest URL and Canvas ID. The Canvas ID is used to determine the initial canvas.
- Another query updates the resource list, al. ‘catalog’, which is shown when the user hits the button in the top left of the workspace control panel. It is from there that the user can select a resource to be drawn into an active window.

It currently requires two extensions to be installed and configured:
- Semantic MediaWiki
- ReconciliationAPI for the `profileid` which determines how the autocomplete input is supposed to work.

Parameters:
* `usepanel`
* `panelprofileid`
* `paneldefault`
* `smwqueryforwindows`
* `smwqueryforcatalog`

Example:

```
{{#iiif-mirador:
...
|usepanel=true
|panelprofileid=70444
|smwqueryforwindows={{#ask: [[Class::Subject:manuscript items]] [[Contains text::@@@]]
|?-Has subobject.IIIF manifest URL=manifestid 
|?Has target URI=canvasid
|?Is item in MS=object
}}
|smwqueryforcatalog={{#ask: [[Class::Subject:textual witnesses]] [[MS contains text::@@@]] 
|?Is item in MS.-For page.IIIF manifest URL=manifestid
|?Is item in MS=object
}}
}}
```
