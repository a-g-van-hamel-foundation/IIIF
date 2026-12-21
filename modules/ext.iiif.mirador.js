"use strict";

( function() {
	/**
	 * MiradorLib exposes:
	 * mount( elementId, config, enabledPlugins ),
	 * unmount( elementId ), whenManifestLoaded,
	 * localStorageAdapter( canvasId, user ),
	 * actions, selectors, available,
	 * getController( elementId ), which contains:
	 * whenManifestLoaded( elementId, manifestId ),
	 * getWindows(), addWindow/removeWindow(), 
	 * addToCatalog, etc.
	 */
	const MiradorLib = require( "ext.iiif.mirador.lib" );
	const MiradorPlugins = {};
	const MiradorAnnotator = require( "ext.iiif.mirador.annotations" );
	const LocalStorageUtil = require( "ext.iiif.localstorage" );

	// For self-documentation:
	const availableMiradorPlugins = [ "annotationeditor", "canvaslink", "imagecropper", "imagetools", "textoverlay", "share" ];

	const miradorElements = document.querySelectorAll( ".iiif-mirador-instance" );
	miradorElements.forEach( function( el, index ) {
		initMirador( el, el.dataset, index, null );
	});

	/**
	 * Initialise Mirador viewer instance
	 * @param {HTMLElement} el
	 * @param {DOMStringMap} dataset
	 * @param {number} index
	 * @param {object} App
	 */
	function initMirador( el, dataset, index, App ) {
		let instanceId = null;
		if ( el.id !== null && el.id !== "" ) {
			instanceId = el.id;
		} else {
			// No id so let's invent and apply one
			instanceId = "mirador-frame-" + ( index + 1 );
			el.id = instanceId;
		}

		// Manifest/canvas data
		const defaultManifest = "";
		const valueSep = dataset.valuesep ?? "^^";
		const manifestIdFromSource = dataset.manifestUrl ?? defaultManifest;
		const canvasIdFromSource = dataset.canvasid ?? null;

		const allowUrlParams = ( dataset.allowUrlParams ?? "true" ) === "true";
		let manifestArr = [];
		let canvasId = [];
		[ manifestArr, canvasId ] = getManifestRefs( manifestIdFromSource, canvasIdFromSource, allowUrlParams, valueSep );

		// Standard Mirador options
		const selectedTheme = dataset.theme;
		const mainColor = dataset.mainColor ?? "#000";
		const workspaceType = dataset.workspaceType;
		const thumbNavPositionRaw = dataset.thumbnavPosition;
		const thumbNavPosition = thumbNavPositionRaw == "automated"
			? ( hasMobileWidth() ? "far-bottom" : "far-right" )
			: thumbNavPositionRaw;

		// Mostly boolean options
		const options = getOptionsFromDataset( el, dataset );

		let catalogObjArr = [];
		const catalogUrls = dataset.catalogUrls
			? dataset.catalogUrls.split( valueSep )
			: [];
		for ( var i = 0; i < catalogUrls.length; i++ ) {
			let obj = {};
			obj["manifestId"] = catalogUrls[i].trim();
			catalogObjArr[i] = obj;
		}

		// Mirador plugins:
		const pluginOptions = getPluginOptions( el, dataset );

		let annotConfig = {};
		if ( pluginOptions.annotationsEnabled == true ) {
			annotConfig = MiradorAnnotator.createAnnotConfig( MiradorLib );
		}

		const currentUrl = 'https:' + mw.config.get( 'wgServer' ) + mw.config.get( 'wgScriptPath' ) + location.pathname + "?";
		const pageUrl = ( el.hasAttribute('data-page-url') ) ? el.getAttribute('data-page-url') : currentUrl;

		// filteritems - see below - todo
		const windowsArr = populateWindows( manifestArr, canvasId, options, pluginOptions );

		/* Config for Mirador */
		const config = {
			id: instanceId,
			annotations: {
				htmlSanitizationRuleSet: 'iiif', // See src/lib/htmlRules.js for acceptable values
				filteredMotivations: [ 'oa:commenting', 'oa:tagging', 'sc:painting', 'commenting', 'tagging', 'describing', 'highlighting' ]
			},
			window: {
				defaultView: options.windowsDefaultView,
				allowFullscreen: options.allowWindowsFullscreen, // WindowTopBar only
				allowClose: options.allowWindowsClose,
				sideBarOpenByDefault: false,
				highlightAllAnnotations: options.highlightAllAnnotations,
				hideWindowTitle: options.hideWindowTitle,
				allowTopMenuButton: options.allowTopMenuButton,
				//defaultSideBarPanel: 'annotations',
				views: [
					{ key: 'single', behaviors: [ "individuals", "paged" ] },
					{ key: 'book', behaviors: [ "paged" ] },
					{ key: "scroll", behaviors: [ "continuous" ] },
					{ key: "gallery" }
				],
				// Plugin options
				imageToolsEnabled: pluginOptions.imageToolsEnabled,
				imageToolsOpen: pluginOptions.imageToolsOpen,
				canvasLink: {
					active: true,
					enabled: pluginOptions.canvasLinkEnabled,
					singleCanvasOnly: false,
					getCanvasLink: ( { manifestId, visibleCanvases } ) => {
						const canvasIds = visibleCanvases.map(
							(canvas) => canvas.id
						);
						//const canvasIndices = canvases.map(
						//  (canvas) => canvas.id.split("/").slice(-1)[0]
						//);
						const canvasIdsJoined = canvasIds.join( "," );
						const pageSearchParams = `&manifest=${manifestId}&canvas=${canvasIdsJoined}`;
						return pageUrl + pageSearchParams;
					}
				}
			},
			windows: windowsArr,
			catalog: catalogObjArr,
			requests: {
				postprocessors: [
					( url, responseAction ) => {
						filterManifestItems( el, url, responseAction, valueSep )
					},
				]
			},
			annotation: annotConfig,
			workspace: {
				type: workspaceType,
				showZoomControls: options.showzoomcontrols
			},
			workspaceControlPanel: {
				enabled: options.workspacecontrolpanelenabled
			},
			thumbnailNavigation: {
				defaultPosition: thumbNavPosition,
			},
			selectedTheme: selectedTheme,
			theme: {
				palette: {
					primary: {
						main: mainColor,
					}
				}
			},
			export: {
				config: { filter: ( [ k ] ) => k !== 'requests' }
			}
		};

		console.log( "The config used", config );

		/*
		const testConfig = {
			id: 'mirador-test',
			selectedTheme: selectedTheme,
			theme: {
				palette: {
					primary: {
						main: mainColor,
					}
				}
			},
			thumbnailNavigation: {
				defaultPosition: 'far-bottom',
			},
			windows: [
				{
					manifestId: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
					canvasId: 'https://iiif.bodleian.ox.ac.uk/iiif/canvas/e58b8c60-005c-4c41-a22f-07d49cb25ede.json',
					thumbnailNavigation: 'far-bottom',
					id: "mirador-window-1",
					maximized: false
				}
			]
		};
		*/

		// Mount and return viewer with plugins
		const MiradorInstance = MiradorLib.mount(
			instanceId,
			config,
			// see availableMiradorPlugins above:
			pluginOptions.plugins
		);

		mw.hook( "ext.iiif.mirador.mounted" ).fire( instanceId );

		// Init the interactive panel (Vue)
		if ( el.dataset.usePanel == "true" ) {
			initPanel( el, instanceId );
			// No support yet for methods below, which work
			// best with a more static viewer instance.
			return;
		}

		if ( typeof MiradorInstance !== 'undefined' ) {
			initPostMount( MiradorInstance, 'mirador-window-1', manifestIdFromSource );
		} else {
			// Probably unnecessary!
			setTimeout(function() {
				initPostMount( MiradorInstance, 'mirador-window-1', manifestIdFromSource );
			}, 1000 );
		}
	}

	function initPanel( viewerEl, instanceId ) {
		const panelEl = viewerEl.parentNode.firstChild;
		if ( panelEl == null ) { return; }

		// Mark as mounted, just in case
		if ( panelEl.dataset.mounted ) { return; }
		panelEl.dataset.mounted = "1";

		const Vue = require( "vue" );
		const App = require( "ext.iiif.mirador.panel.components" ).MiradorPanel;
		Vue.createMwApp( App,
			{
				viewerId: instanceId,
				config: panelEl.dataset
			}
		).mount( panelEl );
	}

	function initPostMount( MiradorInstance, canvasWindowId, manifestUrl ) {
		initChangeCanvas( MiradorInstance );
		showCurrentCanvasID( MiradorInstance, canvasWindowId );
		MiradorAnnotator.setButtonToPrintAnnotations( "storage-annotations-textarea-button", manifestUrl );
		MiradorAnnotator.setButtonToLoadAnnotationStorage( "add-annotations-to-storage", "" );
		MiradorAnnotator.setButtonToClearStorage( manifestUrl, "clear-annotations-from-storage" );
	}

	function getOptionsFromDataset( el, dataset ) {
		const options = {};
		options.windowsMaximized = ( dataset.windowsMaximized ?? "false" ) === "true";
		options.windowsDefaultView = dataset.windowsDefaultview;
		options.allowWindowsClose = ( dataset.windowsAllowClose ?? "true" ) !== "false";
		options.allowWindowsFullscreen = ( dataset.windowsAllowFullscreen ?? "true" ) !== "false";
		options.allowTopMenuButton = ( dataset.allowTopMenuButton ?? "true" ) !== "false";
		options.highlightAllAnnotations = ( dataset.highlightAllAnnotations ?? "true" ) === "true";
		options.hideWindowTitle = ( dataset.hideWindowTitle ?? "true" ) === " true";

		options.workspacecontrolpanelenabled = dataset.workspaceControlPanelEnabled == "true";
		options.showzoomcontrols = dataset.showZoomControls == "true";

		return options;
	}

	function getPluginOptions( el, dataset ) {
		const pluginOptions = {};
		pluginOptions.annotationsEnabled = ( el.getAttribute('data-annotations-enabled') == 'true' ) ? true : false;
		pluginOptions.canvasLinkEnabled = ( el.getAttribute('data-canvaslink-enabled') == 'true' ) ? true : false;
		pluginOptions.imageCropperEnabled = ( el.getAttribute('data-imagecropper-enabled') == 'false' ) ? false : true;
		pluginOptions.imageToolsEnabled = ( el.getAttribute('data-imagetools-enabled') == 'false' ) ? false : true;
		pluginOptions.imageToolsOpen = ( el.getAttribute('data-imagetools-open') == 'true' ) ? true : false;
		pluginOptions.textOverlayEnabled = ( el.getAttribute('data-textoverlay-enabled') == 'false' ) ? false : true;
		pluginOptions.shareEnabled = dataset.shareEnabled === "true";

		// todo: share plugin

		pluginOptions.plugins = [];
		if ( pluginOptions.annotationsEnabled ) {
			 pluginOptions.plugins.push( "annotationeditor" );
		}
		if ( pluginOptions.canvasLinkEnabled ) {
			 pluginOptions.plugins.push( "canvaslink" );
		}
		if ( pluginOptions.imageCropperEnabled ) {
			 pluginOptions.plugins.push( "imagecropper" );
		}
		if ( pluginOptions.imageToolsEnabled ) {
			 pluginOptions.plugins.push( "imagetools" );
		}
		if ( pluginOptions.textOverlayEnabled ) {
			 pluginOptions.plugins.push( "textoverlay" );
		}
		if ( pluginOptions.shareEnabled ) {
			pluginOptions.plugins.push( "share" );
		}

		return pluginOptions;
	}

	/**
	 * Filters canvas items by canvas id or label, or
	 * multiple ones delimited by `valueSep`. Based on
	 * data attributes:
	 * - data-canvasids-only (param restricttocanvasids)
	 * - data-labels-only (param restricttolabels)
	 *
	 * @todo Add index-based version
	 * @todo Probably retire label-based version
	 * 
	 * @param {HTMLElement} el 
	 * @param {string} url 
	 * @param {object} action response action object
	 * @param {string} valueSep
	 * @returns
	 */
	function filterManifestItems( el, url, action, valueSep ) {
		if ( action.type !== 'mirador/RECEIVE_MANIFEST' ) {
			return;
		}
		if ( el.hasAttribute('data-canvasids-only') ) {
			var selectBy = 'canvasid';
			var canvasIdsOnly = el.getAttribute('data-canvasids-only');
			if ( canvasIdsOnly.trim() == "" ) {
				return;
			}
			var canvasidArr = canvasIdsOnly.split( valueSep ).map(function(item) {
				return item.trim();
			});
		} else if ( el.hasAttribute('data-labels-only') ) {
			var selectBy = 'label';
			var canvasLabelsOnly = el.getAttribute('data-labels-only');
			if ( canvasLabelsOnly.trim() == "" ) {
				return;
			}
			//const canvasLabelsOnly = new URLSearchParams(window.location.search).get('pages');
			var labelArr = canvasLabelsOnly.split( valueSep ).map(function(item) {
				return item.trim();
			});
		} else {
			return;
		}

		var apiVersion = getApiVersionFromManifest( action["manifestJson"] );
		if ( apiVersion === 2 || apiVersion === 1 ) {
			var canvases = action['manifestJson']['sequences'][0]['canvases'];
		} else if (apiVersion === 3) {
			var canvases = action['manifestJson']['items'];
		}

		if ( selectBy == 'canvasid' ) {
			var selectCanvases = filterCanvasesByCanvasId( canvases, canvasidArr, apiVersion );
		} else if ( selectBy == 'label' ) {
			var selectCanvases = filterCanvasesByLabel( canvases, labelArr );
			//const pagesArr = pageLabels.split(',').map( (page) => new Number(page) );
		}

		if (apiVersion === 2 || apiVersion === 1) {
			action['manifestJson']['sequences'][0]['canvases'] = selectCanvases;
		} else if ( apiVersion === 3) {
			action['manifestJson']['items'] = selectCanvases;
		}

	};

	/**
	 * Apply same settings to each window.
	 *
	 * @param {array} manifestArr
	 * @param {*} canvasId
	 * @param {object} options
	 * @param {object} pluginOptions
	 */
	function populateWindows( manifestArr, canvasId, options, pluginOptions ) {
		const windowsArr = [];
		for ( var i = 0; i < manifestArr.length; i++ ) {
			var manifestUrl = manifestArr[i];
			var windowId = 'mirador-window-' + ( i+1 );
			// @todo - support canvasid for windows other than the first.
			var localCanvasId = ( i == 0 ) ? canvasId : "";
			const window = {
				id: windowId,
				manifestId: manifestUrl,
				canvasId: localCanvasId,
				maximized: options.windowsMaximized,
				allowClose: options.allowWindowsClose,
				allowFullscreen: options.allowWindowsFullscreen,
				// Plugin options
				annotation: {
					enabled: pluginOptions.annotationsEnabled
				},
				imageToolsEnabled: pluginOptions.imageToolsEnabled,
				imageToolsOpen: pluginOptions.imageToolsOpen,
				imageCropper: {
					enabled: pluginOptions.imageCropperEnabled,
					active: false
				},
				textOverlay: {
					enabled: pluginOptions.textOverlayEnabled,
					visible: false
				}
			};

			windowsArr[i] = window;
		}
		return windowsArr;
	}

	/**
	 * 
	 * @param {string} manifestIdFromSource
	 * @param {string|} canvasIdFromSource
	 * @param {boolean} allowUrlParams
	 * @param {string} valueSep
	 * @returns {array[array, string|null]}
	 */
	function getManifestRefs( manifestIdFromSource, canvasIdFromSource, allowUrlParams, valueSep ) {
		let iiifManifestUrl = null;
		let canvasId = null;
		if ( allowUrlParams ) {
			// Manifest URL from URL takes precedence over URL from parser function
			let manifestFromUrl = null;
			let canvasIdsFromUrl = [];
			[ manifestFromUrl, canvasIdsFromUrl ] = getDataFromUrl();
			iiifManifestUrl = ( manifestFromUrl !== null && manifestFromUrl !== "" )
				? manifestFromUrl.replaceAll(' ', '_')
				: manifestIdFromSource;
			canvasId = ( canvasIdsFromUrl && canvasIdsFromUrl.length )
				? canvasIdsFromUrl[0]
				: canvasIdFromSource;
		} else {
			iiifManifestUrl = manifestIdFromSource;
			canvasId = canvasIdFromSource;
		}

		if ( iiifManifestUrl == null || iiifManifestUrl == "" ) {
			return [ [], null ];
		}

		const manifestArr = iiifManifestUrl.split( valueSep ).map(function(item) {
			if ( item.trim() !== "" ) { return item.trim() };
		});
		return [ manifestArr, canvasId ];
	}

	/**
	 * 
	 * @returns {Array}
	 */
	function getDataFromUrl() {
		const urlParams = new URLSearchParams( location.search );
		const manifestFromUrl = urlParams.get( "manifest" );
		const canvasIdsFromUrl = urlParams.getAll('canvas') ?? null;
		return [ manifestFromUrl, canvasIdsFromUrl ];
	}


	/**
	 * Checks if the screen is of mobile width
	 * (Not a responsive check)
	 * @returns bool
	 */
	function hasMobileWidth() {
		const minWidth = 768; // Minimum width for desktop devices
		if ( screen.width != undefined && screen.width < minWidth ) {
			return true;
		} else if( document.documentElement.clientWidth != undefined && document.documentElement.clientWidth < minWidth ) {
			// window.innerWidth undefined here
			return true;
		}
		return false;
	}

	/**
	 * Finds elements with 'btn-change-canvas' class and
	 * binds them to an event handler for changing the canvas.
	 * Not designed to work with multiple instances.
	 * 
	 * data-canvas-window - should default to canvas-window-1
	 * data-canvas 
	 * data-scroll = true/false - call to scrollIntoView
	 */
	function initChangeCanvas( miradorInstance ) {
		const btnOpenCanvases = document.getElementsByClassName( "btn-change-canvas" );
		if (typeof btnOpenCanvases !== "undefined" && btnOpenCanvases.length > 0) {
			for (var i = 0, len = btnOpenCanvases.length; i < len; i++) {
				setButtonToChangeCanvas( miradorInstance, btnOpenCanvases[i] );
			}
		}
	}

	/** 
	 * Retrieves current canvas ID and does two things with it:
	 * (1) prints it to a textarea with id=iiif-canvas-notifier
	 * (2) copies it to clipboard
	 * @param {*} miradorInstance
	 * @param {*} canvasWindowId
	 */
	function showCurrentCanvasID( miradorInstance, canvasWindowId ) {
		const canvasNotifier = document.getElementById( "iiif-canvas-notifier" );
		if ( canvasNotifier == null ) {
			return;
		}
		var canvasNotifierBtn = canvasNotifier.getElementsByTagName("button")[0];
		var forCanvasWindowId = canvasNotifier.getAttribute( 'data-window' );
		canvasNotifierBtn.addEventListener( "click", (event) => {
			var state = miradorInstance.store.getState();
			var visibleCanvases = state['windows'][canvasWindowId]['visibleCanvases'][0];
			var textarea1 = canvasNotifier.getElementsByTagName("textarea")[0];
			textarea1.value = visibleCanvases;
			navigator.clipboard.writeText( visibleCanvases );
		});
	}

	

	/**
	 * HTML dataset: data-canvas-window, data-canvas, data-xywh,
	 * data-scroll.
	 * @param {*} miradorInstance 
	 * @param {Element} btn
	 */
	function setButtonToChangeCanvas( miradorInstance, btn ) {
		btn.addEventListener( "click", function() {
			// default to first window if not specified
			var canvasWindowId = this.getAttribute('data-canvas-window') ?? 'mirador-window-1';
			var canvasId = ( this.getAttribute('data-canvas') !== "" ) ? this.getAttribute('data-canvas') : "";
			var xywh = this.getAttribute('data-xywh') ?? "";
			var scrollIntoView = this.getAttribute('data-scroll') ?? 'true';

			// Access values before dispatch destroys viewers
			var state = miradorInstance.store.getState();
			if ( state['viewers'][canvasWindowId] == null ) {
				var rotation = 0;
				var flip = false;
			} else {
				var rotation = state['viewers'][canvasWindowId]['rotation'];
				var flip = state['viewers'][canvasWindowId]['flip'];
			}

			// Best to use single view for these kinds of actions
			miradorInstance.store.dispatch( MiradorLib.actions.setWindowViewType( canvasWindowId, "single" ) );

			// set canvas
			if ( canvasId == "next" ) {
				var canvasAction = MiradorLib.actions.setNextCanvas( canvasWindowId );
			} else if ( canvasId == "previous" ) {
				var canvasAction = MiradorLib.actions.setPreviousCanvas( canvasWindowId );
			} else {
				var canvasAction = MiradorLib.actions.setCanvas( canvasWindowId, canvasId );
			}
			miradorInstance.store.dispatch( canvasAction );

			// Set viewport zoom - currently disabled
			if ( xywh !== "" ) {
				var view = getZoomLevelView( xywh, rotation, flip );
				var zoomAction = MiradorLib.actions.updateViewport( canvasWindowId, view );
				//miradorInstance.store.dispatch(zoomAction);
				setTimeout(() => {
					miradorInstance.store.dispatch( zoomAction );
				}, 500 );
			}

			if ( scrollIntoView == 'true' ) {
				document.getElementById( canvasWindowId ).scrollIntoView();
			}
			},
			false
		);
	}

	function returnIfNotNull( input, fallback ) {
		if ( input !== null ) {
			return input;
		} else {
			return fallback;
		}
	}  

	/**
	 * cf. https://github.com/utkdigitalinitiatives/exhibits/blob/main/src/components/yith/Mirador.js
	 */
	function getZoomLevelView( xywh, rotation, flip ) {
		const arr = xywh.split(",");
		// Box to zoom to
		var boxToZoom = {
			x: parseInt( arr[0] ),
			y: parseInt( arr[1] ),
			width: parseInt( arr[2] ),
			height: parseInt( arr[3] )
		};
		var zoomCenter = {
			x: boxToZoom.x + boxToZoom.width / 2,
			y: boxToZoom.y + boxToZoom.height / 2
		};
		var res = {
			flip: flip,
			rotation: parseInt(rotation),
			x: zoomCenter.x,
			y: zoomCenter.y,
			zoom: 1 / boxToZoom.width
		};
		return res;
	}

	/**
	 * UNUSED?
	 * Attempt at reverse engineering zoom to xywh fragment 
	 * Best bet, cannot really work
	 * Need to calculate height (image, window)
	 * @param window HTMLelement
	 */
	function getRegionCoordinates( x, y, zoom ) {
		const boxToZoomWidth = 1 / zoom ;
		const boxToZoomheight = boxToZoomWidth ;
		//const boxToZoomheight = window.innerHeight; // @todo calculate that of the current window
		const boxToZoomX = x - ( boxToZoomWidth * 2 );
		// y: boxToZoom.y + boxToZoom.height / 2
		const boxToZoomY = y - ( boxToZoomheight * 2 );
		const str = boxToZoomX.toString() + "," + boxToZoomY.toString() + "," + boxToZoomWidth.toString() + "," + boxToZoomWidth.toString();
		return str;
	}

	/* Methods for filtering canvases (restrictto...) */
	/**
	 * Return array of canvases based on canvas id
	 * @param {array} canvases
	 * @param {array} canvasIds
	 * @param {array} apiVersion
	 * @returns 
	 */
	function filterCanvasesByCanvasId( canvases, canvasIds, apiVersion ) {
		var newCanvases = [];
		var idAttr = ( apiVersion === 3 ) ? 'id' : '@id';
		canvasIds.map( (canvasid) => canvases.forEach( el => {
				if ( el[idAttr] == canvasid ) {
					newCanvases.push( el );
				}
			})
		);
		return newCanvases;
	}

	/**
	 * Return array of canvases based on label
	 * @param array canvases 
	 * @param array labelNames 
	 * @returns 
	 */
	function filterCanvasesByLabel( canvases, labelNames ) {
		var newCanvases = [];
		labelNames.map( (label) => canvases.forEach( el => {
				if ( el['label'] == label ) {
					newCanvases.push( el );
				}
			})
		);
		return newCanvases;
	}

	/**
	 * @param {object} manifest 
	 * @returns {number}
	 */
	function getApiVersionFromManifest( manifest ) {
		if ( manifest['@context'] == 'http://iiif.io/api/presentation/3/context.json' ) {
			return 3;
		} else if ( manifest['@context'] == 'http://iiif.io/api/presentation/2/context.json' ) {
			return 2;
		} else {
			return 1;
		}
	}

	// Expose these functions to the Vue panel
	module.exports = {
		mount: MiradorLib.mount,
		getController: MiradorLib.getController,
		available: MiradorLib.available
	};

}() );
