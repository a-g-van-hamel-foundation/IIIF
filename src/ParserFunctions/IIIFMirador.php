<?php

/**
 * Parser functions for #iiif-mirador, and others
 * ext.iiif.mirador.core
 */

namespace IIIF\ParserFunctions;

use MediaWiki\Html\Html;
use IIIF\ParserFunctions\IIIFParserFunctionUtils;
#use MediaWiki\MediaWikiServices;
#use MediaWiki\MainConfigNames;
#use MediaWiki\OutputPage;
#use MediaWiki\ParserOutput;
#use MediaWiki\PPFrame;
#use MediaWiki\Revision\RevisionRecord;

class IIIFMirador {

	/**
	 * Runs #iiif-mirador and initialises js module
	 * @todo: consider singlecanvasonly
	 */
	public function runMiradorPF( $parser, $frame, $params ) {
		if ( $params == null || gettype( $params ) == 'undefined' ) {
			return false;
		}

		$paramsAllowed = [
			"id" => null,
			"manifest" => "",
			"canvasid" => null,
			"catalogurls" => null,
			"restricttolabels" => null,
			"restricttocanvasids" => null,
			"theme" => "light", //light, dark
			"workspacetype" => "mosaic",// mosaic, elastic
			"thumbnavposition" => "off",// off, far-bottom or far-right
			"defaultview" => "single",// single, book, gallery
			"windowsmaximized" => "true",
			"allowwindowclose" => "true",
			"allowwindowfullscreen" => "true",
			"allowtopmenubutton" => "true",
			"maincolor" => "#1967d2",
			"highlightallannotations" => "false",
			"hidewindowtitle" => "false",
			"valuesep" => "^^",
			// plugins:
			"imagetoolsenabled" => "false",
			"imagetoolsopen" => "false",
			"imagecropperenabled" => "false",
			"canvaslinkenabled" => "false",
			"annotationsenabled" => "false",
			"shareenabled" => "false",
			// todo: add shareenabled => "false"
			// textoverlay?
			"pageurl" => "",
			// Whether to allow URL params to deterine the manifest and canvas
			"allowurlparams" => "false"
		];
		[ $id, $manifestURL, $canvasID, $catalogUrls, $labelsOnly, $canvasIdsOnly, $theme, $paramWorkspaceType, $paramThumbNavPosition, $windowsDefaultView, $windowsMaximized, $allowWindowClose, $allowWindowFullscreen, $allowTopMenuButton, $mainColor, $highlightAllAnnotations, $hideWindowTitle, $valueSep, $imageToolsEnabled, $imageToolsOpen, $imageCropperEnabled, $canvasLinkEnabled, $annotationsEnabled, $shareEnabled, $basePageUrl, $allowUrlParams ] = array_values( IIIFParserFunctionUtils::extractParams( $frame, $params, $paramsAllowed ) );

		$parser->getOutput()->addModules( [ 'ext.iiif.mirador.core' ] );

		$config = [
			"id" => $id,
			"class" => "iiif-mirador-instance miradorframe",
			"data-manifest-url" => $manifestURL,
			"data-canvasid" => $canvasID,
			"data-theme" => $theme,
			"data-main-color" => $mainColor,
			"data-workspace-type" => $paramWorkspaceType,
			"data-thumbnav-position" => $paramThumbNavPosition,
			"data-catalog-urls" => $catalogUrls,
			"data-windows-maximized" => $windowsMaximized,
			"data-windows-defaultview" => $windowsDefaultView,
			"data-windows-allow-close" => $allowWindowClose,
			"data-windows-allow-fullscreen" => $allowWindowFullscreen,
			"data-allow-top-menu-button" => $allowTopMenuButton,
			"data-highlight-all-annotations" => $highlightAllAnnotations,
			"data-hide-window-title" => $hideWindowTitle,
			"data-labels-only" => $labelsOnly,//else null
			"data-canvasids-only" => $canvasIdsOnly,//else null
			"data-imagetools-enabled" => $imageToolsEnabled,
			"data-imagetools-open" => $imageToolsOpen,
			"data-imagecropper-enabled" => $imageCropperEnabled,
			"data-canvaslink-enabled" => $canvasLinkEnabled,
			"data-textoverlay-enabled" => 'true',
			"data-share-enabled" => $shareEnabled,
			"data-page-url" => $basePageUrl,
			"data-annotations-enabled" => $annotationsEnabled,
			"data-valuesep" => $valueSep,
			"data-allow-url-params" => $allowUrlParams
		];
		$str = Html::element( 'div', $config, "" );
		return $str;
	}

	/**
	 * 
	 * {{#mirador-change-canvas:}}
	 * window
	 * canvas = canvas id, or 'previous' or 'text'
	 */
	public function runCanvasBtn ( $parser, $frame, $params ) {
		$windowid = "mirador-window-1";
		$class = "btn";
		$text = $canvasid = $xywh = "";
		$scroll = 'true';
		foreach ( $params as $i => $param ) {
			$paramExpanded = $frame->expand($param);
			$keyValPair = explode( '=', $paramExpanded, 2 );
			$paramName = trim( $keyValPair[0] );
			$value = ( array_key_exists(1, $keyValPair) ) ? trim( $keyValPair[1] ) : "";
			switch ( $paramName ) {
				case 'canvas': $canvasid = $value;
				break;
				case 'window': $windowid = $value;
				break;
				case 'class': $class = $value;
				break;
				case 'text': $text = $value;
				break;
				case 'scroll': $scroll = $value;
				break;
				case 'xywh': $xywh = $value;
				break;
			}
		}
		$str = "<button class='btn-change-canvas {$class}' data-canvas='{$canvasid}' data-xywh='{$xywh}' data-canvas-window='{$windowid}' data-scroll='{$scroll}'>{$text}</button>";
		return [ $str, 'noparse' => false, 'isHTML' => false ];
	}

	/**
	 * {{#mirador-annot:}}
	 * Previously separate: {{#mirador-load-annotations-into-storage:pageid= |text= }}
	 * @todo i18n
	 */
	public function runAnnot( $parser, $frame, $params ) {
		if ( $params == null || $params == 'undefined' ) {
			return false;
		}
		// Defaults
		$action = $class = $pageId = $label = null;
		
		foreach ( $params as $param ) {
			$paramExpanded = $frame->expand( $param );
			$keyValPair = explode( '=', $paramExpanded, 2 );
			$paramName = trim( $keyValPair[0] );
			$value = ( array_key_exists(1, $keyValPair) ) ? trim( $keyValPair[1] ) : "";			
			switch ( $paramName ) {
				case 'action': $action = $value;
				break;
				case 'label': $label = $value;
				break;
				case 'pageid': $pageId = $value;
				break;
				case 'class': $class = $value;
				break;
			}
		}

		if ( $action == "addtostorage" && $pageId !== null ) {
			// Add annotatiins from page to local storage
			$label = ( $label !== null ) ? $label : "Add annotations to local storage";
			$class = ( $class !== null ) ? $class : "btn btn-success";
			$attributes = [
				"id" => "add-annotations-to-storage",
				"class" => $class,
				"data-pageid" => $pageId
			];
		} elseif( $action == "clearstorage" ) {
			// Create button that clears annotations relevant to present manifest from localStorage
			$label = ( $label !== null ) ? $label : "Clear annotations from storage";
			$class = ( $class !== null ) ? $class : "btn btn-danger";
			$attributes = [
				"id" => "clear-annotations-from-storage",
				"class" => $class
			];
		} elseif( $action == "print" ) {
			// Create button that prints annotations to textarea
			$label = ( $label !== null ) ? $label : "Print annotations to textarea";
			$textareaId = "storage-annotations-textarea-button";
			$class = ( $class !== null ) ? $class : "btn btn-dark";
			$attributes = [
				"id" => $textareaId,
				"class" => $class,
				"data-targetid" => "storage-annotations-textarea" // currently fixed
			];
		} else {
			return;
		}

		$res = Html::rawElement( "button", $attributes, $label );
		return [ $res, 'noparse' => false, 'isHTML' => false ];

	}

	/**
	 * @todo
	 * Parser function to retrieve documentation about each parameter used
	 * Use i18n.
	 */
	public static function getParserDocs() {
		$docObj = [
			"manifest" => "",
			"canvasid" => "",
			"catalogurls" => "",
			"allowtopmenubutton" => "Configure if window view and thumbnail display menu are visible or not. Corresponds to allowTopMenuButton. Default: true;",
			"hidewindowtitle" => "Configure if the window title is shown in the window title bar or not. Corresponds to hideWindowTitle in Mirador. Default: false."
		];
		// ...
	}

}
