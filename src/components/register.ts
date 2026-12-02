/*
 * 注册全局组件，类似 element-ui
 * 全局组件使用
 */
import type { App } from "vue";
import AircasLoading from "./AircasLoading.vue";
import AircasPanel from "./AircasPanel.vue";
import AircasTimeline from "./AircasTimeline.vue";
import ApiNameSuggestHint from "./ApiNameSuggestHint/ApiNameSuggestHint.vue";
import BehaviorDetailDrawer from "./BehaviorDetailDrawer.vue";
import BehaviorParameterConfig from "./BehaviorParameterConfig/BehaviorParameterConfig.vue";
import BehaviorTestDialog from "./BehaviorTestDialog/BehaviorTestDialog.vue";
import BehaviorTreeExecPanel from "./BehaviorTreeExecPanel.vue";
import BehaviorTreeTestDialog from "./BehaviorTreeTestDialog.vue";
import FunctionOperatorDetailDrawer from "./FunctionOperatorDetailDrawer/FunctionOperatorDetailDrawer.vue";
import OnboardingGuideOverlay from "./OnboardingGuide/OnboardingGuideOverlay.vue";
import OntologyGlobalSearchField from "./OntologyGlobalSearchField/OntologyGlobalSearchField.vue";
import OntologyRelationGraph2d from "./OntologyRelationGraph2d.vue";
import OntologyRelationGraph3d from "./OntologyRelationGraph3d.vue";

export default (app: App) => {
  app.component("AircasLoading", AircasLoading);
  app.component("AircasPanel", AircasPanel);
  app.component("AircasTimeline", AircasTimeline);
  app.component("ApiNameSuggestHint", ApiNameSuggestHint);
  app.component("BehaviorDetailDrawer", BehaviorDetailDrawer);
  app.component("BehaviorParameterConfig", BehaviorParameterConfig);
  app.component("BehaviorTestDialog", BehaviorTestDialog);
  app.component("BehaviorTreeExecPanel", BehaviorTreeExecPanel);
  app.component("BehaviorTreeTestDialog", BehaviorTreeTestDialog);
  app.component("FunctionOperatorDetailDrawer", FunctionOperatorDetailDrawer);
  app.component("OnboardingGuideOverlay", OnboardingGuideOverlay);
  app.component("OntologyGlobalSearchField", OntologyGlobalSearchField);
  app.component("OntologyRelationGraph2d", OntologyRelationGraph2d);
  app.component("OntologyRelationGraph3d", OntologyRelationGraph3d);
};
