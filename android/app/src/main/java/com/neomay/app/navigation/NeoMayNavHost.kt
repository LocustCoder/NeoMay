package com.neomay.app.navigation

import androidx.compose.runtime.Composable
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.neomay.app.ui.editor.EditorScreen
import com.neomay.app.ui.home.HomeScreen
import com.neomay.app.ui.home.HomeViewModel

object Routes {
    const val HOME = "home"
    const val EDITOR = "editor/{projectId}"

    fun editor(projectId: String): String = "editor/$projectId"
}

@Composable
fun NeoMayNavHost() {
    val navController = rememberNavController()

    NavHost(
        navController = navController,
        startDestination = Routes.HOME,
    ) {
        composable(Routes.HOME) {
            val viewModel: HomeViewModel = viewModel()
            HomeScreen(
                onOpenProject = { projectId ->
                    navController.navigate(Routes.editor(projectId))
                },
                viewModel = viewModel,
            )
        }

        composable(
            route = Routes.EDITOR,
            arguments = listOf(navArgument("projectId") { type = NavType.StringType }),
        ) { entry ->
            val projectId = entry.arguments?.getString("projectId").orEmpty()
            EditorScreen(
                projectId = projectId,
                onExit = {
                    if (!navController.popBackStack()) {
                        navController.navigate(Routes.HOME)
                    }
                },
            )
        }
    }
}
