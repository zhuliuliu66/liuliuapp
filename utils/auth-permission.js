const AUTH_DENIED_MESSAGE = '您当前的部门或角色无权访问，请切换相应部门或角色'

const normalizeRole = (role) => {
  const r0 = role == null ? '' : String(role).trim().toLowerCase()
  if (!r0) return ''
  if (r0 === 'manager' || r0 === 'manger') return 'manger'
  if (r0 === 'developer' || r0 === 'develop' || r0 === 'admin') return 'developer'
  if (r0 === 'approver' || r0 === 'approve') return 'approve'
  if (r0 === 'report') return 'reporter'
  if (r0 === 'audit') return 'auditor'
  if (r0 === 'record') return 'recorder'
  return r0
}

const normalizeRoleList = (role, roles) => {
  const merged = []
  const append = (value) => {
    const r = normalizeRole(value)
    if (!r) return
    if (!merged.includes(r)) {
      merged.push(r)
    }
  }
  append(role)
  if (Array.isArray(roles)) {
    roles.forEach((it) => append(it))
  }
  return merged
}

const normalizeDepartmentList = (rawDepartments, primaryDepartment) => {
  const result = []
  const append = (value) => {
    if (value == null) return
    String(value)
      .trim()
      .split(/[，,、/;\s]+/)
      .map((it) => it.trim())
      .filter((it) => !!it)
      .forEach((it) => {
        if (!result.includes(it)) {
          result.push(it)
        }
      })
  }
  if (Array.isArray(rawDepartments)) {
    rawDepartments.forEach((it) => append(it))
  } else {
    append(rawDepartments)
  }
  append(primaryDepartment)
  return result
}

const getCurrentUserContext = (currentUser) => {
  const cur = currentUser && typeof currentUser === 'object' ? currentUser : {}
  const role = normalizeRole(cur.role)
  const roles = normalizeRoleList(cur.role, cur.roles)
  const department = cur.department == null ? '' : String(cur.department).trim()
  const departments = normalizeDepartmentList(cur.departments, department)
  return {
    username: cur.username == null ? '' : String(cur.username).trim(),
    role,
    roles,
    company: cur.company == null ? '' : String(cur.company).trim(),
    department,
    departments
  }
}

const PAGE_RULES = {
  '/pages/project/index.vue': {
    departments: ['工程部']
  },
  '/pages/project/relocation/index.vue': {
    departments: ['维护部']
  }
}

const BUTTON_RULES = {
  '/pages/project/home.vue': {
    create: {
      departments: ['工程部'],
      roles: ['developer', 'admin_2', 'manger', 'worker', 'debugger', 'judge', 'achive']
    },
    statistics: {
      departments: ['工程部'],
      roles: ['developer', 'admin_2', 'manger', 'judge', 'achive']
    },
    debug: {
      departments: ['工程部'],
      roles: ['developer', 'admin_2', 'manger', 'debugger', 'judge', 'achive']
    },
    admin: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2', 'manger']
    },
    relocation: {
      departments: ['维护部'],
      roles: [
        'developer',
        'admin_3',
        'admin_2',
        'manger',
        'reporter',
        'auditor',
        'recorder',
        'worker',
        'judge',
        'achive'
      ]
    }
  },
  '/pages/project/index.vue': {
    create: {
      departments: ['工程部'],
      roles: ['developer', 'manger']
    },
    export: {
      departments: ['工程部'],
      roles: ['developer', 'admin_2', 'manger', 'worker', 'judge', 'achive']
    },
    advancedEdit: {
      departments: ['工程部'],
      roles: ['developer', 'manger']
    },
    mock: {
      departments: ['工程部'],
      roles: ['developer', 'manger']
    },
    legacy: {
      departments: ['工程部'],
      roles: ['developer', 'admin_2', 'manger', 'worker', 'judge', 'achive']
    }
  },
  '/pages/project/relocation/index.vue': {
    create: {
      departments: ['维护部'],
      roles: ['developer', 'admin_3', 'manger', 'reporter']
    },
    export: {
      departments: ['维护部'],
      roles: ['developer', 'admin_3', 'admin_2', 'manger', 'auditor', 'recorder', 'judge', 'achive']
    },
    advancedEdit: {
      departments: ['维护部'],
      roles: ['developer', 'admin_3']
    },
    mock: {
      departments: ['维护部'],
      roles: ['developer', 'admin_3']
    }
  },
  '/pages/warehouse/index.vue': {
    inbound: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'approve', 'in_house']
    },
    outbound: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'out_house']
    },
    requisition: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'manger', 'worker', 'debugger']
    },
    approval: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2', 'manger', 'approve', 'in_house', 'out_house']
    },
    management: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2']
    },
    inventory: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2', 'manger', 'approve', 'out_house', 'debugger']
    },
    consumption: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2', 'manger', 'out_house', 'worker']
    }
  },
  '/pages/warehouse/management/index.vue': {
    category: {
      departments: ['工程部', '维护部'],
      roles: ['developer']
    },
    inventory: {
      departments: ['工程部', '维护部'],
      roles: ['developer']
    },
    project: {
      departments: ['工程部', '维护部'],
      roles: ['developer', 'admin_2']
    }
  }
}

const matchRule = (ctx, rule) => {
  if (!rule) return true
  const allowDepartments = Array.isArray(rule.departments) ? rule.departments : []
  const allowRoles = Array.isArray(rule.roles) ? rule.roles : []
  const depPass =
    allowDepartments.length === 0 ||
    allowDepartments.some((dep) => ctx.departments.includes(dep))
  const rolePass =
    allowRoles.length === 0 ||
    allowRoles.some((r) => ctx.roles.includes(normalizeRole(r)))
  return depPass && rolePass
}

const canAccessPage = (pagePath, ctx) => {
  const rule = PAGE_RULES[pagePath] || null
  return matchRule(ctx, rule)
}

const canAccessButton = (pagePath, buttonKey, ctx) => {
  const page = BUTTON_RULES[pagePath] || {}
  const rule = page[buttonKey] || null
  return matchRule(ctx, rule)
}

const showDeniedAndRedirect = (fallbackUrl) => {
  if (typeof uni !== 'undefined' && uni && typeof uni.showToast === 'function') {
    uni.showToast({
      title: AUTH_DENIED_MESSAGE,
      icon: 'none'
    })
  }
  const target = fallbackUrl || '/pages/index/index'
  setTimeout(() => {
    if (typeof uni !== 'undefined' && uni && typeof uni.navigateBack === 'function') {
      uni.navigateBack({
        fail: () => {
          if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
            uni.reLaunch({ url: target })
          }
        }
      })
    } else if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
      uni.reLaunch({ url: target })
    }
  }, 300)
}

export {
  AUTH_DENIED_MESSAGE,
  normalizeRole,
  normalizeRoleList,
  normalizeDepartmentList,
  getCurrentUserContext,
  canAccessPage,
  canAccessButton,
  showDeniedAndRedirect
}
