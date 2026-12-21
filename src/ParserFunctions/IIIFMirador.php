<?php

/**
 * Parser functions for #iiif-mirador, and others
 * ext.iiif.mirador.core
 */

namespace IIIF\ParserFunctions;

use MediaWiki\Html\Html;
use MediaWiki\Parser\PPFrame;
use IIIF\ParserFunctions\IIIFParserFunctionUtils;

class IIIFMirador {

	/**
	 * Runs #iiif-mirador and initialises js module
	 * @todo: consider singlecanvasonly
	 */
	public function runMiradorPF( $parser, $frame, $params ) {
		if ( gettype( $params ) == 'undefined' || $params == null ) {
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
			"workspacecontrolpanelenabled" => "true",
			"allowwindowclose" => "true",
			"allowwindowfullscreen" => "true",
			"allowtopmenubutton" => "true",
			"maincolor" => "#1967d2",
			"highlightallannotations" => "false",
			"hidewindowtitle" => "false",
			"showzoomcontrols" => "true",
			"valuesep" => "^^",
			// plugins:
			"imagetoolsenabled" => "false",
			"imagetoolsopen" => "false",
			"imagecropperenabled" => "false",
			"canvaslinkenabled" => "false",
			"annotationsenabled" => "false",
			"shareenabled" => "false",
			// todo: add shareenabled => "false"
			"textoverlayenabled" => "true",
			"pageurl" => "",
			// Whether to allow URL params to deterine the manifest and canvas
			"allowurlparams" => "false",
			"panel" => "false",
			"panelprofileid" => null,
			"paneldefault" => ""
		];
		[ $id, $manifestURL, $canvasID, $catalogUrls, $labelsOnly, $canvasIdsOnly, $theme, $paramWorkspaceType, $paramThumbNavPosition, $windowsDefaultView, $windowsMaximized, $workspaceControlPanelEnabled, $allowWindowClose, $allowWindowFullscreen, $allowTopMenuButton, $mainColor, $highlightAllAnnotations, $hideWindowTitle, $showZoomControls, $valueSep, $imageToolsEnabled, $imageToolsOpen, $imageCropperEnabled, $canvasLinkEnabled, $annotationsEnabled, $shareEnabled, $textoverlayEnabled, $basePageUrl, $allowUrlParams, $usePanel, $panelProfileId, $panelDefault ] = array_values( IIIFParserFunctionUtils::extractParams( $frame, $params, $paramsAllowed ) );

		$paramsOriginal = [
			"smwqueryforwindows" => null,
			"smwqueryforcatalog" => null
		];
		[ $smwQueryForWindows, $smwQueryForCatalog ] = array_values( IIIFParserFunctionUtils::extractParams( $frame, $params, $paramsOriginal , true ) );

		/*
		$test2 = $frame->getArgument( "test" );
		foreach ( $params as $param ) {
			$paramExpanded = $frame->expand( $param, PPFrame::NO_ARGS | PPFrame::NO_TEMPLATES );
			$keyValPair = explode('=', $paramExpanded, 2);
			$paramName = trim( $keyValPair[0] );
			if ( $paramName == "test" ) {
				$value = ( array_key_exists( 1, $keyValPair) ) ? trim( $keyValPair[1] ) : "";
			}
		}
		*/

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
			"data-workspace-control-panel-enabled" => $workspaceControlPanelEnabled,
			"data-windows-defaultview" => $windowsDefaultView,
			"data-windows-allow-close" => $allowWindowClose,
			"data-windows-allow-fullscreen" => $allowWindowFullscreen,
			"data-allow-top-menu-button" => $allowTopMenuButton,
			"data-highlight-all-annotations" => $highlightAllAnnotations,
			"data-hide-window-title" => $hideWindowTitle,
			"data-show-zoom-controls" => $showZoomControls,
			"data-labels-only" => $labelsOnly,//else null
			"data-canvasids-only" => $canvasIdsOnly,//else null
			"data-imagetools-enabled" => $imageToolsEnabled,
			"data-imagetools-open" => $imageToolsOpen,
			"data-imagecropper-enabled" => $imageCropperEnabled,
			"data-canvaslink-enabled" => $canvasLinkEnabled,
			"data-share-enabled" => $shareEnabled,
			"data-textoverlay-enabled" => $textoverlayEnabled,
			"data-page-url" => $basePageUrl,
			"data-annotations-enabled" => $annotationsEnabled,
			"data-valuesep" => $valueSep,
			"data-allow-url-params" => $allowUrlParams,
			// panel
			"data-use-panel" => $usePanel
		];

		$panelConfig = [
			"class" => "mirador-panel",
			"data-panel-profile-id" => $panelProfileId,
			"data-panel-default" => $panelDefault
		];
		// SMW queries for panel
		if ( $smwQueryForWindows ) {
			$panelConfig["data-smw-query-for-windows"] = base64_encode(
				trim( str_replace( [ "{{#ask:", "}}" ], "", $smwQueryForWindows ) )
			);
		}
		if ( $smwQueryForCatalog ) {
			$panelConfig["data-smw-query-for-catalog"] = base64_encode(
				trim( str_replace( [ "{{#ask:", "}}" ], "", $smwQueryForCatalog ) )
			);
		}

		if ( $usePanel == "true" ) {
			$parser->getOutput()->addModules( [ "ext.iiif.mirador.panel" ] );
			$viewer = Html::rawElement( 'div', $config, "" );
			$panel = Html::rawElement( 'div', $panelConfig, "" );
			$res = Html::rawElement( 'div', [ "class" => "mirador-wrapper" ], $panel . $viewer );
			return [ $res, 'noparse' => true, 'isHTML' => false ];
		} else {
			$parser->getOutput()->addModules( [ "ext.iiif.mirador.core" ] );
			$viewer = Html::element( 'div', $config, "" );
			return $viewer;
		}
	}

	/**
	 * #iiif-mirador-change-canvas:
	 * window
	 * canvas = canvas id, or 'previous' or 'text'
	 */
	public function runChangeCanvas( $parser, $frame, $params ) {
		if ( gettype( $params ) == "undefined" || $params == null ) {
			return false;
		}

		$paramsAllowed = [
			"window" => "mirador-window-1",
			"canvas" => "",
			"xywh" => "",
			"scroll" => "true",
			"text" => "",
			"class" => "btn"
		];

		[ $windowid, $canvasid, $xywh, $scroll, $text, $class ] = array_values( IIIFParserFunctionUtils::extractParams( $frame, $params, $paramsAllowed ) );

		$str = "<button class='btn-change-canvas {$class}' data-canvas='{$canvasid}' data-xywh='{$xywh}' data-canvas-window='{$windowid}' data-scroll='{$scroll}'>{$text}</button>";

		return [ $str, 'noparse' => false, 'isHTML' => false ];
	}

	/**
	 * #mirador-annot:
	 * Previously separate: {{#mirador-load-annotations-into-storage:pageid= |text= }}
	 * @todo i18n
	 */
	public function runAnnot( $parser, $frame, $params ) {
		if ( gettype( $params ) == "undefined" || $params == null ) {
			return false;
		}

		$paramsAllowed = [
			"action" => null,
			"label" => null,
			"pageid" => null,
			"class" => null
		];

		[ $action, $label, $pageId, $class ] = array_values( IIIFParserFunctionUtils::extractParams( $frame, $params, $paramsAllowed ) );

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
