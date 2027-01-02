local vars = require("variables")

hl.config({
    input = {
        kb_layout          = "de,us",
        numlock_by_default = false,
        repeat_delay       = 250,
        repeat_rate        = 35,
        focus_on_close     = 1,

        touchpad           = {
            natural_scroll       = true,
            disable_while_typing = vars.touchpadDisableTyping,
            scroll_factor        = vars.touchpadScrollFactor,
        },
    },

    binds = {
        scroll_event_delay = 0,
        -- else it stays on top of the workspace you go to, and new windows land in it
        hide_special_on_workspace_change = true,
    },

    cursor = {
        hotspot_padding = 1,
    },
})
