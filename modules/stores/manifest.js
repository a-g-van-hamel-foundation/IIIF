const { defineStore } = require( "pinia" );
const { computed, ref, ComputedRef, Ref } = require( "vue" );

/**
 * Pinia store for working with IIIF manifest data,
 * notably canvases such as the current canvas being viewed.
 */
module.exports = exports = defineStore( "manifest", () => {

	/**
	 * Current canvas index.
	 * @type {Ref<Array>}
	 */
	const canvasItems = ref( {} );

	/**
	 * Current canvas index.
	 * @type {Ref<?Number>}
	 */
	const currentCanvasIndex = ref( 0 );

	/**
	 * Current canvas item (object). Must be kept aligned with
	 * currentCanvasIndex.
	 * @type {Ref<?Object>}
	 */
	const currentCanvasItem = ref( null );

	/**
	 * Typically called once because a list of canvas items
	 * is only rarely dynamic.
	 * @param {Array} items
	 */
	function setCanvasItems( items ) {
		canvasItems.value = items;
	}

	function getCanvasItems( items ) {
		return canvasItems.value;
	}

	function updateCurrentCanvas( idx, canvasItem ) {
		currentCanvasIndex.value = idx;
		currentCanvasItem.value = canvasItem;
	}

	function getCurrentCanvasIndex() {
		return currentCanvasIndex.value ?? 0;
	}

	function getCurrentCanvas() {
		return currentCanvasItem.value ?? null;
	}

	return {
		canvasItems,
		setCanvasItems,
		getCanvasItems,
		currentCanvasIndex,
		currentCanvasItem,
		updateCurrentCanvas,
		getCurrentCanvasIndex,
		getCurrentCanvas
	}

} );
