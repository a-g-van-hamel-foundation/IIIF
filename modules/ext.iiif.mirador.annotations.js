( function ( mw, $ ) {
	'use strict';

const MiradorAnnotator = {

	setAnnotConfig: function( MiradorLib, MiradorPlugins ) {
		const MiradorAnnotationPlugin = MiradorLib.default.MiradorAnnotationPlugin;
		const annotationAdapter = MiradorLib.default.adapter;

		const annotConfig = {
			adapter: MiradorLib.default.adapter,
			exportLocalStorageAnnotations: true,
			enabled: true
		};
		MiradorPlugins.push( MiradorAnnotationPlugin );

		mw.loader.using( [ 'ext.iiif.localstorage' ], function ( require ) {	
			const LocalStorageUtil = require( 'ext.iiif.localstorage' );
			// Should be a dynamic function
			var canvasIds = [];
			$.getJSON( iiifManifestUrl, function( data ) {
				var apiVersion = getApiVersionFromManifest( data );
				if (apiVersion === 2) {
					var canvases = data.sequences[0].canvases;
					canvases.forEach( function (canvas) {
						canvasIds.push( canvas['@id'] );
					});
				} else if (apiVersion === 3) {
					data.items.forEach( function (canvas) {
						canvasIds.push( canvas['id'] );
					});
				}
				var annotArr = LocalStorageUtil.initFetchAnnotations( canvasIds );
			});
		} );
		MiradorAnnotator.getAnnotationsFromStorage( iiifManifestUrl, true, false );
	},

	/**
	 * Enable button to print annotations to textarea
	 * (cf. #mirador-annot)
	 */
	setButtonToPrintAnnotations: function( btnId ) {
		//var id = 'storage-annotations-textarea-button';
		var storAnnotBtn = document.getElementById( btnId );
		if ( storAnnotBtn !== null ) {
			storAnnotBtn.addEventListener( "click", function() {
				// clear storage only when the page is refreshed
				MiradorAnnotator.getAnnotationsFromStorage( manifestUrl, true, false );
			});
		}
	},

	/**
	 * Fetches annotations from local storage
	 * Optionally, clears them
	 * @param string iiifManifestUrl 
	 * @param bool print
	 * @param bool clearStorage 
	 */
	getAnnotationsFromStorage: function( iiifManifestUrl, print = true, clearStorage = false,  ) {
		mw.loader.using( [ 'ext.iiif.localstorage' ], function ( require ) {	
			const LocalStorageUtil = require( 'ext.iiif.localstorage' );
			// Should be a dynamic function
	
			var canvasIds = [];
			$.getJSON( iiifManifestUrl, function( data ) {
				var apiVersion = getApiVersionFromManifest( data );
				if (apiVersion === 2) {
					var canvases = data.sequences[0].canvases;
					canvases.forEach( function (canvas) {
						canvasIds.push( canvas['@id'] );
					});
				} else if (apiVersion === 3) {
					data.items.forEach( function (canvas) {
						canvasIds.push( canvas['id'] );
					});
				}
				var annotArr = LocalStorageUtil.initFetchAnnotations( canvasIds );
				//console.log( annotArr );

				// Options: print, clearStorage

				if ( print == true ) {
					// print to textarea
					var str = annotArr.toString();
					var str = ( str.startsWith( "[" ) ) ? str  : `[${str}]`;
					var storAnnotTextarea = document.getElementById( 'storage-annotations-textarea' );
					storAnnotTextarea.value = str;
				}

				if ( clearStorage == true ) {
					//console.log( annotArr );
					//console.log( typeof( annotArr ) );
					var annotKeys = LocalStorageUtil.getAnnotationKeysFromLocalStorage( canvasIds );
					annotKeys.forEach( function( id ) {
						//var itemId = "localStorage://?canvasId=" + id;
						//console.log( id );
						localStorage.removeItem( id );
					});
				}
				
			});
		} );
	},

	/**
	 * @todo revise
	 * Either fetch directly from page
	 * Or get annotations from API - maybe make it easier to return what's needed for local storage
	 */
	transferAnnotationStrToLocalStorage: function( annotPageId ) {
		const LocalStorageUtil = require( 'ext.iiif.localstorage' );
		var domain = 'https:' + mw.config.get( 'wgServer' ) + mw.config.get( 'wgScriptPath' ) + "/api.php";
		var apiUrl = domain + `?action=iiif-annotations&format=json&annotid=${annotPageId}&v=3&dest=localstorage`;
		//console.log( apiUrl );
		$.getJSON( apiUrl, function( data ) {
			var rawText = data.raw;
			//console.log( rawText );
			LocalStorageUtil.addItemStrToLocalStorage( data.raw );
		});
	},

	setButtonToClearStorage: function( iiifManifestUrl, btnId ) {
		var btn = document.getElementById( btnId );
		if ( btn !== null ) {
			btn.addEventListener( "click", function() {
				MiradorAnnotator.getAnnotationsFromStorage( iiifManifestUrl, false, true );
			});
		} else {
			// console.log( "Button not found..." );
		}
	},

	/**
	 * 
	 * @param {*} annotPageId 
	 * @param {*} btnId
	 */
	setButtonToLoadAnnotationStorage: function( btnId ) {
		var btn = document.getElementById( btnId );
		if ( btn !== null ) {
			var annotPageId = btn.getAttribute( 'data-pageid' );
			btn.addEventListener( "click", function() {
				MiradorAnnotator.transferAnnotationStrToLocalStorage( annotPageId );
			});
		} else {
			// console.log( "Button not found..." );
		}
	}

};

mw.MiradorAnnotator = MiradorAnnotator;
module.exports = MiradorAnnotator;

}( mediaWiki, jQuery ) );
