#!/usr/bin/env bash
# Monitor iio-sensor-proxy and rotate display, pen, touch screen and built-in touchpad together via hyprctl eval (Lua state)

rotate() {
    hyprctl eval "hl.monitor({ output = \"eDP-1\", mode = \"preferred\", position = \"auto\", scale = 1, transform = $1 })"
    # Pen and touch screen take the same transform numbers as the monitor
    hyprctl eval "hl.config({ input = { touchdevice = { transform = $1, output = \"eDP-1\" }, tablet = { transform = $1, output = \"eDP-1\" } } })"
    # Built-in touchpad only (it turns with the laptop); external mice stay on the desk, so they are left alone
    for dev in elan06fa:00-04f3:327e-touchpad elan06fa:00-04f3:327e-mouse; do
        hyprctl eval "hl.device({ name = \"$dev\", rotation = $(( $1 * 90 )) })"
    done
}

monitor-sensor | while read -r line; do
    case "$line" in
        *normal*)    rotate 0 ;;
        *right-up*)  rotate 3 ;;
        *bottom-up*) rotate 2 ;;
        *left-up*)   rotate 1 ;;
    esac
done
