<?php
/**
 * Plugin Name: CosméCoût — Calculatrice cosmétique
 * Description: Intègre la calculatrice de coût de revient, de marge et de prix cible CosméCoût via le shortcode [cosmecout].
 * Version: 1.0.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: CosmeSolutions
 * Text Domain: cosmecout
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'COSMECOUT_VERSION', '1.0.0' );
define( 'COSMECOUT_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'COSMECOUT_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Enregistre les scripts et feuilles de style compilés localement.
 * Les ressources ne sont chargées que lorsque le shortcode [cosmecout] est rendu.
 */
function cosmecout_register_assets() {
	$js_path  = COSMECOUT_PLUGIN_DIR . 'assets/cosmecout.js';
	$css_path = COSMECOUT_PLUGIN_DIR . 'assets/cosmecout.css';

	$js_ver  = file_exists( $js_path ) ? (string) filemtime( $js_path ) : COSMECOUT_VERSION;
	$css_ver = file_exists( $css_path ) ? (string) filemtime( $css_path ) : COSMECOUT_VERSION;

	wp_register_style(
		'cosmecout-style',
		COSMECOUT_PLUGIN_URL . 'assets/cosmecout.css',
		array(),
		$css_ver
	);

	wp_register_script(
		'cosmecout-app',
		COSMECOUT_PLUGIN_URL . 'assets/cosmecout.js',
		array(),
		$js_ver,
		true
	);
}
add_action( 'wp_enqueue_scripts', 'cosmecout_register_assets' );

/**
 * Rendu du shortcode [cosmecout].
 *
 * @return string
 */
function cosmecout_render_shortcode() {
	wp_enqueue_style( 'cosmecout-style' );
	wp_enqueue_script( 'cosmecout-app' );

	return '<div class="cosmecout-wp-wrapper" data-cosmecout-mount="true"><noscript><p>Activez JavaScript pour utiliser la calculatrice CosméCoût.</p></noscript></div>';
}
add_shortcode( 'cosmecout', 'cosmecout_render_shortcode' );
