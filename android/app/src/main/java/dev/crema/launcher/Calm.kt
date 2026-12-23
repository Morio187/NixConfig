package dev.crema.launcher

import android.animation.ValueAnimator
import android.content.Context
import androidx.activity.ComponentActivity
import androidx.compose.runtime.CompositionContext
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.platform.createLifecycleAwareWindowRecomposer

// "Less motion", as the laptop's Back office switch: every animation snaps to its end and the cat's loops rest
object Calm {
    fun on(ctx: Context) = ctx.getSharedPreferences("crema", Context.MODE_PRIVATE).getBoolean("still", false)
    // crema's own switch, or the phone's "remove animations"
    fun still(ctx: Context) = on(ctx) || !ValueAnimator.areAnimatorsEnabled()
    // null while off: Compose then follows the phone's own animation speed
    @OptIn(ExperimentalComposeUiApi::class)
    fun recomposer(a: ComponentActivity): CompositionContext? = if (!on(a)) null else a.window.decorView.createLifecycleAwareWindowRecomposer(
        object : MotionDurationScale { override val scaleFactor = 0f }, a.lifecycle)
}
