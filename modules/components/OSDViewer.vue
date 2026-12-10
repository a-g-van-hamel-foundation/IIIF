<template>
<div class="osd-viewer">
	<div class="osd-viewer-toolbar">
		<osd-viewer-navigation
			class="osd-nav-toolbar"
			:id="toolbarId"
			:length="length"
			:initial-index="currentCanvasIndex"
			:menu-items="tocMenuItems"
			:is-enabled="isNavigationEnabled"
			@send-nav-direction="getNavDirection"
		></osd-viewer-navigation>
		<osd-viewer-tools
			:rotation="rotation"
			:show-drawing-tool="showDrawingTool"
			@send-rotation="setRotation"
			:full-screen="fullScreen"
			@send-full-screen="setFullScreen"
			@emit-filters="setFilters"
		></osd-viewer-tools>
	</div>
	<div
		:id="id"
		class="osviewer"
		style="height:calc(100vh - 100px);width:auto;"
	></div>
</div>
</template>

<script>
const { defineComponent, ref, computed, watch, onMounted } = require("vue");
const useManifestStore = require( "../stores/manifest.js" );
const { storeToRefs } = require( "pinia" );
const OpenSeadragon = require( "openseadragon" );
const OSDViewerNavigation = require( "./OSDViewerNavigation.vue" );
const OSDViewerTools = require ("./OSDViewerTools.vue" );

module.exports = defineComponent( {
	name: "OSDViewer",
	components: {
		"osd-viewer-navigation": OSDViewerNavigation,
		"osd-viewer-tools": OSDViewerTools
	},
	props: {
		id: {
			type: String, default: "openseadragon-viewer"
		},
		// needed for fullscreen only
		containerId: {
			type: String
		},
		prefixUrl: {
			type: String
		},
		sequenceMode: {
			type: Boolean, default: true 
		},
		tileSources: {
			type: Array, default: []
		},
		tocMenuItems: {
			type: Array, default: []
		},
		canvasItems: {
			type: Array, default: []
		},
		isNavigationEnabled: {
			type: Boolean, default: true
		},
		isViewerMode: {
			type: Boolean, default: false
		}
	},
	// OSDViewerTools: emitAnnotationToggle
	emits: [ "emitAnnotationToggle" ],
	updated() {
		//console.log( "OSDViewer has been updated." );
	},
	setup( props, { emit } ) {
		const manifestStore = useManifestStore();
		const { currentCanvasIndex } = storeToRefs( manifestStore );

		const OSDViewer = ref( null );
		const toolbarId = ref( props.id + "-toolbar" );
		const osdViewerOptions = {
			id: props.id,
			prefixUrl: props.prefixUrl,
			sequenceMode: props.sequenceMode,
			tileSources: props.tileSources,
			showRotationControl: true,
			showSequenceControl: false,
			showNavigationControl: false,
			preserveViewport: true,
			maxZoomPixelRatio: 4,
			toolbar: toolbarId.value,
			// showReferenceStrip: false,
			initialPage: currentCanvasIndex.value ?? 0
		}
		const length = ref( props.tileSources.length );
		onMounted( () => {
			if ( length.value !== 0 ) {
				initOSDViewer( osdViewerOptions );
			}
		} );

		// Currently unused
		watch( osdViewerOptions, (n, o) => {
			if ( n !== o ) {
				initOSDViewer( n );
			}
		} );

		/**
		 * Initialise OSD viewer with give OSD options
		 * and expose it to parent.
		 * canvasItems, OSDViewer
		 * @param {object} options 
		 */
		function initOSDViewer( options ) {
			OSDViewer.value = new OpenSeadragon.Viewer( options );

			// Emit viewer back to parent
			emit( 'emitOsdViewer', OSDViewer.value );

			manifestStore.updateCurrentCanvas( currentCanvasIndex.value, props.canvasItems[ currentCanvasIndex.value ] );
			/*
			OSDViewer.value.addHandler( "page", function( event ) {
				// @@@ No need for updatePageIndex( event.page );
				// because of getNavDirection()
			} );
			OSDViewer.value.addHandler( 'open', function( evt ) {
				//console.log( "OPENED", evt );
				// includes current canvas id and eventSource
			} );
			*/
		}

		/**
		 * Update and navigate to current canvas.
		 * @param {int} index
		 */
		function updatePageIndex( index ) {
			// debugLog( "updatePageIndex with index", index );

			// Navigate
			if ( OSDViewer.value !== null ) {
				OSDViewer.value.goToPage( index );
			}

			// Update URL
			updateCanvasIndexInUrl( index );

			// Update store
			debugLog( "props.canvasItems[index]", props.canvasItems[index] );
			manifestStore.updateCurrentCanvas( index, props.canvasItems[index] );
		}

		function updateCanvasIndexInUrl( index ) {
			const baseUrl = window.location.origin + window.location.pathname;
			const urlParams = new URLSearchParams( window.location.search );
			urlParams.set( "cdx", index );
			history.replaceState( { canvasIndex: index }, "", baseUrl + "?" + urlParams );
		}

		/**
		 * Let navigation menu direct to new page index.
		 * @param newIndex
		 */
		function getNavDirection( newIndex ) {
			if ( typeof newIndex !== 'undefined' ) {
				updatePageIndex( newIndex );
			}
		}

		// Unused? Get current page index from the viewer
		function getCurrentPageIndex() {
			return OSDViewer.value.currentPage();
		}

		const showDrawingTool = ref( true );
		if ( props.isViewerMode ) {
			showDrawingTool.value = false;
		}

		const rotation = ref( 0 );
		function setRotation( newRotation ) {
			rotation.value = newRotation;
			OSDViewer.value.viewport.setRotation( newRotation );
		}

		const fullScreen = ref( false );
		/**
		 * Launch full-screen mode.
		 * We are not using OSDViewer.value.setFullScreen( n )
		 * since it is restricted to the viewer.
		 * @param {bool} n new value
		 */
		function setFullScreen( n ) {
			fullScreen.value = n;
			const osdViewerEl = document.getElementById( props.id );
			const container = document.getElementById( props.containerId );
			if ( n ) {
				container.requestFullscreen();
				osdViewerEl.style.height = "100vh";
			} else {
				osdViewerEl.style.height = "calc(100vh - 100px)";
				// Check we are still in fullscreen mode
				// because user may have pressed ESC
				if ( document.fullscreenElement ) {
					document.exitFullscreen();
				}
			}
		}

		/**
		 * @param {object} v
		 * @param {string} v.brightness
		 * @param {string} v.contrast
		 * @param {string} v.saturation
		 */
		function setFilters( v ) {
			let canv = OSDViewer.value.canvas.getElementsByTagName( "canvas" );
			canv[0].style.filter = `brightness(${v.brightness}%) contrast(${v.contrast}%) saturate(${v.saturation}%)`;
		}

		// Unused?
		function zoomIn() {
			const currentZoom = OSDViewer.value.viewport.getZoom();
			OSDViewer.value.viewport.zoomTo( currentZoom * 1.5 );
		}
		function zoomOut() {
			const currentZoom = OSDViewer.value.viewport.getZoom();
			OSDViewer.value.viewport.zoomTo( currentZoom / 1.5 );
		}

		// Dev only
		function debugLog( msg = "(No message)", loggable = "" ) {
			//console.log( "OSDViewer: " + msg, loggable );
		}

		return {
			toolbarId,
			length,
			OSDViewer,
			currentCanvasIndex,
			showDrawingTool,
			rotation,
			setRotation,
			fullScreen,
			setFullScreen,
			setFilters,
			debugLog,

			initOSDViewer,
			updatePageIndex,
			updateCanvasIndexInUrl,
			getNavDirection
		}
	}

} );
</script>

<style>
.osd-viewer-container {
	height:100%;
}
.osd-viewer {
	height:100%;
	max-height:100vh;
}
.osd-viewer-toolbar {
	display:flex;
	justify-content:space-between;
}

</style>
