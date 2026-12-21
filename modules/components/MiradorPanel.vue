<template>

<div class="mirador-panel-ui">
	<cdx-message v-if="!ready" type="notice">
		{{ $i18n( 'iiif-mirador-panel-waiting' ).text() }}
	</cdx-message>

	<template v-else>

		<template
			v-for="field in profileSchema.properties"
			:key="viewerId + `-` + field.name"
		>
			<dynamic-form-field
				:ref="field.name"
				:name="field.name"
				:input-type="field.inputType"
				:label="field.label",
				:api-type="field.apiType"
				:api-url="field.apiUrl || null"
				v-model:input-value="selectedText"
			></dynamic-form-field>
		</template>

		<ul class="result-summary">
			<li>Active windows: {{ windows.length }} </li>
			<li>Resources: {{ catalog.length }}</li>
		</ul>

		<!--
		<cdx-button action="progressive" weight="primary" @click="runSMWQuery">Discover</cdx-button>
		-->

		<!-- Select manifest then canvas option
		<cdx-field>
			<template #label>{{ $i18n( 'iiif-mirador-panel-manifest' ).text() }}</template>
			<cdx-text-input v-model="manifestUrl" input-type="url" @change="loadCanvases"></cdx-text-input>
		</cdx-field>
	
		<cdx-message v-if="error" type="error">{{ error }}</cdx-message>

		<cdx-field v-if="canvasItems.length">
			<template #label>{{ $i18n( 'iiif-mirador-panel-canvas' ).text() }}</template>
			<cdx-select
				v-model:selected="canvasId"
				:menu-items="canvasItems"
				:default-label="$i18n( 'iiif-mirador-panel-canvas-default' ).text()"
			></cdx-select>
		</cdx-field>

		<cdx-button action="progressive" weight="primary" :disabled="!manifestUrl" @click="add">
			{{ $i18n( 'iiif-mirador-panel-add' ).text() }}
		</cdx-button>
		-->

		<!-- active windows:
		<ul class="items-selected">
			<li v-for="w in windows" :key="w.id">
				<span>{{ w.manifestId }} 
				<br><small>{{ w.canvasId }}</small>
				</span>
				<cdx-button size="small" @click="removeWindow( w.id )">
				{{ $i18n( 'iiif-mirador-panel-remove' ).text() }}
				</cdx-button>
			</li>
		</ul>
		-->

	</template>

</div>

</template>

<script>
const { defineComponent, ref, watch } = require( 'vue' );
const { DynamicFormField } = require( "ext.iiif.form.components" );

const { CdxButton, CdxField, CdxMessage, CdxSelect, CdxTextInput } = require( '@wikimedia/codex' );
const useMiradorWindows = require( './composable.useMiradorWindows.js' );

function pickLabel( label ) {
	if ( !label ) { return ''; }
	if ( typeof label === 'string' ) { return label; }
	if ( Array.isArray( label ) ) { return pickLabel( label[ 0 ] ); }
	return pickLabel( Object.values( label )[ 0 ] );     // IIIF 3 language map
}

function listCanvases( json ) {
	const canvases = Array.isArray( json.items )
		? json.items 
		: // IIIF Presentation 3
		( ( json.sequences && json.sequences[ 0 ] && json.sequences[ 0 ].canvases ) || [] ); // v2

	return canvases.map( ( c, i ) => {
		const id = c.id || c[ '@id' ];
		return { value: id, label: pickLabel( c.label ) || ( '#' + ( i + 1 ) ) };
	} );
}

/**
 * Assistant panel to Mirador
 */
module.exports = exports = defineComponent( {
	name: 'MiradorPanel',
	components: {
		DynamicFormField,
		CdxButton, CdxField, CdxMessage, CdxSelect, CdxTextInput
	},
	props: {
		viewerId: { type: String, required: true },
		config: { type: Object, required: false }
	},
	setup( props ) {
		const { ready, windows, catalog, loadManifest, addWindow, removeWindow, addToCatalog, removeFromCatalog, setCanvas } = useMiradorWindows( props.viewerId );

		const baseUrl = mw.config.get("wgServer") + ( mw.config.get("wgScriptPath") || "" ) + "/api.php";
		const manifestUrl = ref( '' );
		const canvasItems = ref( [] );
		const canvasId = ref( null );
		const error = ref( '' );

		const defaults = ref( {
			text: props.config.panelDefault ?? ""
		});
		const selectedText = ref( defaults.value["text"] );
		//runSMWQuery()
		watch( selectedText, ( n, o ) => {
			runSMWQuery();
		} );

		const profileId = props.config.panelProfileId ?? "";
		const profileSchema = ref( {
			properties: [ {
				name: "text",
				inputType: "lookup",
				label: "Text",
				apiType: "reconciliation",
				apiUrl: baseUrl + `?action=recon-suggest-entity&format=json&source=smw&profile=${profileId}&offset=0&limit=25&prefix=`,
				multiple: `false`
			} ]
		} );

		async function loadCanvases() {
			canvasItems.value = [];
			canvasId.value = null;
			error.value = '';
			if ( !manifestUrl.value ) { return; }
			try {
				canvasItems.value = listCanvases( await loadManifest( manifestUrl.value ) );
			} catch ( e ) {
				error.value = e.message;
			}
		}

		function add() {
			addWindow( { manifestId: manifestUrl.value, canvasId: canvasId.value || undefined } );
		}

		function clearWindows() {
			windows.value.forEach( ( w ) => { removeWindow( w.id ); } );
		}

		function clearCatalog() {
			catalog.value.forEach( ( w ) => { removeFromCatalog( w.manifestId ); } );
		}

		function runSMWQuery() {
			if ( selectedText.value == [] ) { return; };
			let text = selectedText.value[0];
			runSMWQueryForWindows( text );
			runSMWQueryForCatalog( text );
		}
	
		function runSMWQueryForCatalog( text ) {
			if ( !props.config.smwQueryForCatalog ) {
				return;
			}
			// Decode base64, replace placeholder
			let smwQueryForCatalog = window.atob( props.config.smwQueryForCatalog ).replaceAll( "@@@", text );

			const smwAskApi = new mw.ForeignApi( baseUrl, { anonymous: false } );
			const smwAskParams = {
				action: "ask",
				format: "json",
				formatversion: "2",
				api_version: "3",
				query: smwQueryForCatalog
			};

			clearCatalog();

			smwAskApi.post( smwAskParams )
			.done( ( data ) => {
				data.query.results.forEach( ( result ) => {
					// console.log( 'result', result );
					let resultKey = Object.keys( result )[0];
					let manifestId = null;
					for ( const [k, v] of Object.entries( result[resultKey].printouts ) ) {						
						// console.log( 'printout', k, v );
						if ( k == "manifestid" ) { manifestId = v[0]; }
					}
					if ( manifestId ) {
						// todo: maybe check it's not already there
						addToCatalog( { manifestId: manifestId } );
					}

				} );
				//
			} );

		}

		function runSMWQueryForWindows( text ) {
			// console.log( "selectedText.value", selectedText.value );
			//if (  selectedText.value == [] ) { return; };
			//let text = selectedText.value[0];

			// Get base64-encoded query template from dataset config
			// and replace variable/placeholder '@@@'
			if ( !props.config.smwQueryForWindows ) {
				console.warning( "No SMW query defined for Mirador windows." );
				return;
			}
			let smwQueryForWindows = window.atob( props.config.smwQueryForWindows ).replaceAll( "@@@", text );

			const smwAskApi = new mw.ForeignApi( baseUrl, { anonymous: false } );
			const smwAskParams = {
				action: "ask",
				format: "json",
				formatversion: "2",
				api_version: "3",
				query: smwQueryForWindows
			};

			clearWindows();

			smwAskApi.post( smwAskParams )
			.done( ( data ) => {
				data.query.results.forEach( ( result ) => {
					// console.log( 'result', result );
					let resultKey = Object.keys( result )[0];
					let manifestId = null;
					let canvasId = undefined;
					for ( const [k, v] of Object.entries( result[resultKey].printouts ) ) {						
						//console.log( 'printout', k, v );
						if ( k == "manifestid" ) { manifestId = v[0]; }
						if ( k == "canvasid" ) { canvasId = v[0]; }
					}
					if ( manifestId ) {
						// removeWindow
						addWindow( { manifestId: manifestId, canvasId: canvasId } );
					}
				} );

			} )
			.fail( (error) => {
				console.error("Query failed...", error);
			});
		}

		//addToCatalog( { manifestId: "https://www.isos.dias.ie/static/manifests/NLI_MS_G_7.json" } );

		return {
			ready,
			windows,
			catalog,
			manifestUrl,
			canvasItems,
			canvasId,
			error,
			loadCanvases,
			add,
			removeWindow,

			selectedText,
			profileSchema,
			runSMWQuery,
			runSMWQueryForWindows
		};

	}
} );
</script>

<style lang="less">
.items-selected {
	list-style: none;
	padding-left: 0;
	& > li {
		display: flex;
  		justify-content: space-between;
		padding:.4rem;
		border-bottom: .1rem solid #d2d2d2;
	}
}

.result-summary {
	font-size: .8rem;
	color: gray;
	list-style: none;
	padding-left: 0;
	& > li {
		display: inline-block;
		margin-right: .8rem;
	}
	& > li:last-child {
		margin-right: 0;
	}
}
</style>
