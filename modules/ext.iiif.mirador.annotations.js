( function ( mw, $ ) {
	'use strict';

/**
 * Utilities for working with TETRAS-IIIF’s annotation editor
 * relying on local storage and the local storage adapter.
 * @link https://github.com/TETRAS-IIIF/mirador-annotation-editor
 * @link https://github.com/TETRAS-IIIF/mirador-annotation-editor/blob/main/demo/src/index.js
 */

const MiradorAnnotator = {

	/**
	 * @param {object} MiradorLib 
	 * @returns {object}
	 */
	createAnnotConfig: function( MiradorLib ) {
		let userName = mw.user.getName() ?? "Anonymous";
		const annotConfig = {
			adapter: (canvasId) => new MiradorLib.localStorageAdapter( canvasId, userName ),
			allowTargetShapesStyling: true,
			exportLocalStorageAnnotations: true,
			// quillConfig: ...,
			commentTemplates: [],
			debug: false,
			readonly: false,
			tagsSuggestions: [],
		}
		return annotConfig;
	},

	/**
	 * Enable button to print annotations to textarea
	 * (cf. #mirador-annot)
	 */
	setButtonToPrintAnnotations: function( btnId, manifestUrl ) {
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
	 * Fetches annotations from local storage.
	 * Optionally, clears them.
	 * @param string iiifManifestUrl 
	 * @param bool print
	 * @param bool clearStorage 
	 */
	getAnnotationsFromStorage: function( iiifManifestUrl, print = true, clearStorage = false ) {
		mw.loader.using( [ 'ext.iiif.localstorage' ], function ( require ) {	
			const LocalStorageUtil = require( 'ext.iiif.localstorage' );
			// Should be a dynamic function

			var canvasIds = [];
			$.getJSON( iiifManifestUrl, function( data ) {
				var apiVersion = MiradorAnnotator.getApiVersionFromManifest( data );
				if ( apiVersion === 2 ) {
					var canvases = data.sequences[0].canvases;
					canvases.forEach( function (canvas) {
						canvasIds.push( canvas['@id'] );
					});
				} else if ( apiVersion === 3 ) {
					data.items.forEach( function (canvas) {
						canvasIds.push( canvas['id'] );
					});
				}
				var annotArr = LocalStorageUtil.initFetchAnnotations( canvasIds );

				// Options: print, clearStorage

				if ( print == true ) {
					// print to textarea
					var str = annotArr.toString();
					var str = ( str.startsWith( "[" ) ) ? str  : `[${str}]`;
					var storAnnotTextarea = document.getElementById( 'storage-annotations-textarea' );
					storAnnotTextarea.value = str;
				}

				if ( clearStorage == true ) {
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
	},

	/**
	 * @param {object} manifest 
	 * @returns {int}
	 */
	getApiVersionFromManifest: function( manifest ) {
		if ( manifest['@context'] == 'http://iiif.io/api/presentation/3/context.json' ) {
			return 3;
		} else if ( manifest['@context'] == 'http://iiif.io/api/presentation/2/context.json' ) {
			return 2;
		} else {
			return 1;
		}
	}

};

mw.MiradorAnnotator = MiradorAnnotator;
module.exports = MiradorAnnotator;

}( mediaWiki, jQuery ) );
