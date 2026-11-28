import { createRouter, createWebHashHistory } from 'vue-router'
import DirectivesView from '@/views/DirectivesView.vue'
import DirectiveWizardView from '@/views/DirectiveWizardView.vue'
import DirectiveDetailView from '@/views/DirectiveDetailView.vue'

// Hash history so deep links work on GitHub Pages without a 404 fallback.
export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'directives', component: DirectivesView },
    { path: '/new', name: 'directive-new', component: DirectiveWizardView },
    { path: '/:id', name: 'directive', component: DirectiveDetailView },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
