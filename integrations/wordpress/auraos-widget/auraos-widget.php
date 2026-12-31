<?php
/**
 * Plugin Name: AuraOS Services and Booking
 * Description: Embed a published AuraOS catalogue with [auraos business="your-slug" mode="booking"].
 * Version: 1.0.0
 */
defined('ABSPATH') || exit;
add_shortcode('auraos', static function ($attributes) {
    $options = shortcode_atts(array('business' => '', 'mode' => 'booking'), $attributes);
    if (!preg_match('/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/D', $options['business'])) return '';
    if (!in_array($options['mode'], array('booking','floating','catalogue','enquiry'), true)) return '';
    return sprintf('<script src="https://api.aura6media.com/api/v1/public/widget.js" data-business="%s" data-mode="%s" defer></script>',
        esc_attr($options['business']), esc_attr($options['mode']));
});
