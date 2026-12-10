"use strict";

( function() {
	const Vue = require( "vue" );

	function initDraggable( Vue, App, item ) {
		//const Draggable = require("ext.iiif.lib.draggable");
		const createdApp = Vue.createMwApp( App, {} );
		createdApp.mount( item );
	}

	const draggableWidgets = document.querySelectorAll( ".iiif-draggable-widget" );
	draggableWidgets.forEach( function( item ) {
		var App = require( "ext.iiif.draggable.components" ).Draggable;
		initDraggable( Vue, App, item );
	});

}() );
