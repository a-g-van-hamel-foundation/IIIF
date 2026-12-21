/**
 * Utility for letting a Vue component (MiradorPanel)
 * add/remove windows of a Mirador instance created with 
 * ext.iiif.mirador.panel.
 * The controller used is that exposed by the library store.
 */

const { ref, shallowRef, onBeforeUnmount } = require( "vue" );
const { getController } = require( "ext.iiif.mirador.lib" );

module.exports = function useMiradorWindows( elementId ) {	
	const ready = ref( false );
	const windows = shallowRef( [] );
	const catalog = shallowRef( [] );
	let controller = null;
	let stopWatching = null;

	function handleViewerMounted( id ) {
		if ( id !== elementId || controller ) {
			return;
		}
		controller = getController( id );
		windows.value = controller.getWindows();
		catalog.value = controller.getCatalog();
		stopWatching = controller.onChange( ( state ) => {
			windows.value = state.windows;
			catalog.value = state.catalog;
		} );
		/*
		stopWatching = controller.onChange( ( list ) => {
			windows.value = list;
		} );
		 */
		ready.value = true;
	}

	const hook = mw.hook( "ext.iiif.mirador.mounted" );
	//hook.add( handleViewerMounted );
	hook.add( ( id ) => {
		handleViewerMounted( id );
	} );

	onBeforeUnmount( () => {
		hook.remove( handleViewerMounted );
		// Only if Mirador has mounted
		if ( stopWatching ) {
			stopWatching();
		}
	} );

	return {
		ready,
		windows,
		catalog,
		loadManifest: ( url ) => controller.loadManifest( url ),
		addWindow: ( opts ) => controller && controller.addWindow( opts ),
		removeWindow: ( id ) => controller && controller.removeWindow( id ),
		addToCatalog: ( opts ) => controller && controller.addToCatalog( opts ),
		removeFromCatalog: ( id ) => controller && controller.removeFromCatalog( id ),
		setCanvas: ( id, canvasId ) => controller && controller.setCanvas( id, canvasId )
	};

};
