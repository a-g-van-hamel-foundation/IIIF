"use strict";

( function() {
	//const defaultManifest = "https://api.digitale-sammlungen.de/iiif/presentation/v2/bsb00135902/manifest";
	const defaultManifest = "";
	const MiradorPlugins = {};
	const MiradorLib = require( "ext.iiif.mirador.lib" );
	const MiradorAnnotator = require( "ext.iiif.mirador.annotations" );
	const LocalStorageUtil = require( "ext.iiif.localstorage" );
	//const Vue = require( "vue" );
	//const isAnon = mw.user.isAnon();
	//const Pinia = require("pinia");
	//console.log( "I am ext.iiif.mirador.js. Nothing to see here just yet." );

	const miradorElements = document.querySelectorAll( ".iiif-mirador-instance" );
	miradorElements.forEach( function( el, index ) {
		//let App = require( "ext.iiif.mirador.core" ).MiradorStandalone;
		initMirador( el, el.dataset, index, null );
	});

	function initMirador( el, dataset, index, App ) {
		//const MiradorLib = require( "ext.iiif.mirador.lib" );
		// console.log( "MiradorLib", MiradorLib );
		// store.dispatch( actions.focusWindow( 'window-1' ) );

		let instanceId = null;
		if ( el.id !== null && el.id !== "" ) {
			instanceId = el.id;
		} else {
			// No id so let's invent and apply one
			instanceId = "mirador-frame-" + ( index + 1 );
			el.id = instanceId;
		}

		console.log( "instanceId", instanceId );
		//console.log( getDataFromUrl() );
		//console.log( "dataset", dataset );

		// Manifest/canvas data
		const valueSep = dataset.valuesep ?? "^^";
		const manifestFromSource = dataset.manifestUrl ?? defaultManifest;
		const canvasIdFromSource = dataset.canvasid ?? null;
		console.log( "canvasIdFromSource", canvasIdFromSource );

		// todo - new parameter
		const allowUrlParams = ( dataset.allowUrlParams ?? "true" ) === "true";
		let manifestArr = [];
		let canvasId = [];
		[ manifestArr, canvasId ] = getManifestRefs( manifestFromSource, canvasIdFromSource, allowUrlParams, valueSep );
		console.log( "canvasId", canvasId );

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
			/* Optionally, add annotations plugin - todo not ready yet */
			// annotConfig = MiradorAnnotator.setAnnotConfig();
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
					{ key: 'single', behaviors: ['individuals', 'paged'] },
					{ key: 'book', behaviors: ['paged'] },
					{ key: 'scroll', behaviors: ['continuous'] },
					{ key: 'gallery' }
				],
				imageToolsEnabled: pluginOptions.imageToolsEnabled,
				imageToolsOpen: pluginOptions.imageToolsOpen,
				canvasLink: {
					active: true,
					enabled: pluginOptions.canvasLinkEnabled,
					singleCanvasOnly: false,
					getCanvasLink: ( { manifestId, canvases } ) => {
						const canvasIds = canvases.map(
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
			windows: 
				windowsArr,
				selectedTheme: selectedTheme,
				theme: {
					palette: {
						primary: {
							main: mainColor,
						}
					},
				},
				workspace: {
					type: workspaceType
				},
				thumbnailNavigation: {
					defaultPosition: thumbNavPosition,
				},
			catalog: catalogObjArr,
			requests: {
				postprocessors: [
					// todo !
					//filterManifestItems( targetEl, url, action )
				]
			},
			annotation: annotConfig
		};

		const testConfig = {
			id: 'mirador-test',
			theme: {
				transitions: {},
			},
			thumbnailNavigation: {
				defaultPosition: 'far-bottom',
			},
			windows: [
				{
				canvasId: 'https://iiif.bodleian.ox.ac.uk/iiif/canvas/e58b8c60-005c-4c41-a22f-07d49cb25ede.json',
				manifestId: 'https://iiif.bodleian.ox.ac.uk/iiif/manifest/e32a277e-91e2-4a6d-8ba6-cc4bad230410.json',
				thumbnailNavigation: 'far-bottom',
				},
			],
		};

		// Mount returns viewer with plugins
		// const miradorInstance = Mirador.viewer( config, MiradorPlugins );
		const MiradorInstance = MiradorLib.mount(
			instanceId,
			config,
			// options: "annotationeditor", "canvaslink", "imagecropper", "imagetools", "textoverlay", "share"
			pluginOptions.plugins
		);

		//window.MiradorInstance = MiradorInstance;

		// Post interaction methods here...

		//console.log( "typeof", typeof(MiradorInstance) );
		const store = MiradorInstance.store;
		console.log( 'store', store );		
		// todo : manifestFromSource?
		if ( typeof MiradorInstance !== 'undefined' ) {
			initAll( MiradorInstance, 'mirador-window-1', manifestFromSource );
		} else {
			setTimeout(function() {
				initAll( MiradorInstance, 'mirador-window-1', manifestFromSource );
			}, 1000 );
		}
	}

	function initAll( miradorInstance, canvasWindowId, manifestUrl ) {
		initChangeCanvas( miradorInstance );
		showCurrentCanvasID( miradorInstance, canvasWindowId );
		MiradorAnnotator.setButtonToPrintAnnotations( "storage-annotations-textarea-button" );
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
	 * @todo revise!
	 * data-labels-only, data-canvasids-only
	 * @param {*} targetEl 
	 * @param {*} url 
	 * @param {*} action 
	 * @returns 
	 */
	const filterManifestItems = function( targetEl, url, action ) {
		if ( action.type !== 'mirador/RECEIVE_MANIFEST' ) {
			return;
		}
		//var targetEl = document.getElementById('miradorframe');
		if ( targetEl.hasAttribute('data-canvasids-only') ) {
			var selectBy = 'canvasid';
			var canvasIdsOnly = targetEl.getAttribute('data-canvasids-only');
			if ( canvasIdsOnly.trim() == "" ) {
				return;
			}
			// @todo commas are not great as universal delimiters
			var canvasidArr = canvasIdsOnly.split( valueSep ).map(function(item) {
				return item.trim();
			});
		} else if ( targetEl.hasAttribute('data-labels-only') ) {
			var selectBy = 'label';
			var canvasLabelsOnly = targetEl.getAttribute('data-labels-only');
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
		if (apiVersion === 2 || apiVersion === 1) {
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
				imageToolsEnabled: pluginOptions.imageToolsEnabled,
				imageToolsOpen: pluginOptions.imageToolsOpen,
				imageCropper: {
					enabled: pluginOptions.imageCropperEnabled,
					active: false
				},
				textOverlay: {
					enabled: pluginOptions.textOverlayEnabled,
					visible: false
				},
				annotation: {
					enabled: pluginOptions.annotationsEnabled
				},
				allowClose: options.allowWindowsClose,
				allowFullscreen: options.allowWindowsFullscreen
			};
			windowsArr[i] = window;
		}
		return windowsArr;
	}

	/**
	 * 
	 * @param {*} manifestFromSource 
	 * @param {*} canvasIdFromSource 
	 * @param {*} allowUrlParams 
	 * @param {*} valueSep 
	 * @returns 
	 */
	function getManifestRefs( manifestFromSource, canvasIdFromSource, allowUrlParams, valueSep ) {
		let iiifManifestUrl = null;
		let canvasId = null;
		if ( allowUrlParams ) {
			// Manifest URL from URL takes precedence over URL from parser function
			let manifestFromUrl = null;
			let canvasIdsFromUrl = [];
			[ manifestFromUrl, canvasIdsFromUrl ] = getDataFromUrl();
			console.log('canvasIdsFromUrl', canvasIdsFromUrl);
			iiifManifestUrl = ( manifestFromUrl !== null && manifestFromUrl !== "" )
				? manifestFromUrl.replaceAll(' ', '_')
				: manifestFromSource;
			canvasId = ( canvasIdsFromUrl && canvasIdsFromUrl.length )
				? canvasIdsFromUrl[0]
				: canvasIdFromSource;
		} else {
			iiifManifestUrl = manifestFromSource;
			canvasId = canvasIdFromSource;
		}

		if ( iiifManifestUrl == null ) {
			return [ null ];
		}

		const manifestArr = iiifManifestUrl.split( valueSep ).map(function(item) {
			return item.trim();
		});
		return [ manifestArr, canvasId ]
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
				//console.log( el['label'] );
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
				//console.log( el['label'] );
				if ( el['label'] == label ) {
					newCanvases.push( el );
				}
			})
		);
		return newCanvases;
	}

}() );
