import { createRouter, createWebHashHistory } from 'vue-router'
import IntakeRulesView from '@/views/IntakeRulesView.vue'
import IntakeRuleWizardView from '@/views/IntakeRuleWizardView.vue'
import IntakeRuleDetailView from '@/views/IntakeRuleDetailView.vue'

// Hash history so deep links work on GitHub Pages without a 404 fallback.
export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'intakeRules', component: IntakeRulesView },
    { path: '/new', name: 'intakeRule-new', component: IntakeRuleWizardView },
    { path: '/:id', name: 'intakeRule', component: IntakeRuleDetailView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
