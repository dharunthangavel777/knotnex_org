import apiClient from './apiClient';

export const organizationsApi = {
  /**
   * Fetch authenticated user's organization
   */
  async getMyOrganization() {
    try {
      const res = await apiClient.get('/users/me/organization');
      if (res?.data && res.data.id) {
        return res.data;
      }
    } catch {
      // ignore
    }
    return null;
  },

  /**
   * Fetch and merge full organization profile from the same backend sources
   * used by the Mobile application (/users/me/organization, /users/:id, /verifications/my-status).
   */
  async getFullOrgProfile(userId) {
    const [orgRes, userRes, verifRes] = await Promise.allSettled([
      apiClient.get('/users/me/organization'),
      userId ? apiClient.get(`/users/${userId}`) : Promise.resolve(null),
      apiClient.get('/verifications/my-status'),
    ]);

    const org = orgRes.status === 'fulfilled' ? orgRes.value?.data || null : null;
    const user = userRes.status === 'fulfilled' ? userRes.value?.data || null : null;
    const verifStatus = verifRes.status === 'fulfilled' ? verifRes.value?.data || null : null;
    const verifReq = verifStatus?.request || null;

    if (!org && !user && !verifReq) return null;

    const parseJsonObj = (val) => {
      if (!val) return {};
      if (typeof val === 'object' && !Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch {
          return {};
        }
      }
      return {};
    };

    const parseStringArray = (val) => {
      if (Array.isArray(val)) return val.filter(Boolean);
      if (typeof val === 'string' && val.trim()) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch {
          return val.split(',').map((s) => s.trim()).filter(Boolean);
        }
      }
      return [];
    };

    const orgAbout = (org?.about || user?.organization_about || '').trim();
    const isAutoPlaceholderAbout = /^Verified .+ on Knotnex$/i.test(orgAbout);
    const mobileBio = (user?.bio || '').trim();
    const resolvedAbout =
      (isAutoPlaceholderAbout && mobileBio ? mobileBio : orgAbout || mobileBio) || '';

    const mergedSocialLinks = {
      ...parseJsonObj(org?.social_links || user?.organization_social_links),
      ...parseJsonObj(user?.social_links),
    };

    const resolvedDocs = Array.isArray(verifStatus?.documents) && verifStatus.documents.length > 0
      ? verifStatus.documents
      : Array.isArray(verifReq?.documents)
        ? verifReq.documents
        : [];

    const resolvedDocUrls = Array.isArray(verifStatus?.documentUrls) && verifStatus.documentUrls.length > 0
      ? verifStatus.documentUrls
      : Array.isArray(verifReq?.document_urls)
        ? verifReq.document_urls
        : [];

    return {
      ...(org || {}),
      id: org?.id || user?.organization_id || null,
      owner_id: org?.owner_id || user?.id || userId || null,
      name:
        org?.name ||
        user?.registered_org_name ||
        user?.organization_name ||
        verifReq?.organization_name ||
        user?.full_name ||
        '',
      slug: user?.username || org?.slug || user?.organization_slug || '',
      knotnex_id: (() => {
        const raw = (user?.username || org?.slug || user?.organization_slug || '').trim().replace(/^@+/, '');
        if (raw) {
          return /@knotnex$/i.test(raw) ? raw.toLowerCase() : `${raw.toLowerCase()}@knotnex`;
        }
        const fallbackId = org?.id || user?.organization_id || user?.id || userId;
        if (fallbackId) {
          return `org-${String(fallbackId).replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase()}@knotnex`;
        }
        return 'org@knotnex';
      })(),
      type: org?.type || user?.organization_type || '',
      category:
        user?.organization_category ||
        verifStatus?.category ||
        verifReq?.category ||
        org?.type ||
        '',
      sectorCode: org?.user_sector_code || '',
      categoryCode: org?.user_category_code || '',
      logo_url: user?.avatar_url || org?.logo_url || user?.organization_logo || '',
      cover_url: user?.cover_url || org?.cover_url || user?.organization_cover || '',
      about: resolvedAbout,
      mission: org?.mission || user?.organization_mission || '',
      vision: org?.vision || user?.organization_vision || '',
      services: parseStringArray(org?.services ?? user?.organization_services),
      key_activities: parseStringArray(org?.key_activities),
      areas_of_operation: parseStringArray(org?.areas_of_operation),
      achievements: parseStringArray(org?.achievements),
      gallery: parseStringArray(org?.gallery ?? user?.organization_gallery),
      contact_email:
        org?.contact_email ||
        user?.organization_contact_email ||
        user?.organization_email ||
        verifReq?.organization_email ||
        user?.email ||
        '',
      contact_phone:
        user?.phone ||
        org?.contact_phone ||
        user?.organization_contact_phone ||
        user?.organization_phone ||
        verifReq?.phone ||
        '',
      website:
        org?.website ||
        user?.organization_website_url ||
        user?.organization_website ||
        verifReq?.website ||
        '',
      social_links: mergedSocialLinks,
      registration_number:
        org?.registration_number ||
        user?.organization_registration_number ||
        verifStatus?.registrationNumber ||
        verifReq?.registration_number ||
        '',
      established_year: org?.established_year || user?.organization_established_year || '',
      primary_contact_person: org?.primary_contact_person || user?.full_name || '',
      address: org?.address || user?.organization_address || user?.address || verifReq?.address || '',
      city: org?.city || user?.organization_city || user?.city || verifReq?.city || '',
      district: org?.district || user?.organization_district || user?.district || '',
      state: org?.state || user?.organization_state || user?.state || verifReq?.state || '',
      country: org?.country || user?.country || verifReq?.country || '',
      pincode: org?.pincode || user?.pincode || verifReq?.pincode || '',
      is_verified: Boolean(
        org?.is_verified ?? user?.organization_is_verified ?? user?.is_verified
      ),
      verification_status:
        user?.verification_status || verifStatus?.status || (org?.is_verified ? 'APPROVED' : ''),
      followers_count: Number(org?.followers_count ?? user?.followers_count ?? 0),
      following_count: Number(user?.following_count ?? 0),
      posts_count: Number(user?.posts_count ?? 0),
      total_events: Number(org?.total_events ?? 0),
      total_jobs: Number(org?.total_jobs ?? 0),
      total_schemes: Number(org?.total_schemes ?? 0),
      documents: resolvedDocs,
      document_urls: resolvedDocUrls,
      created_at: org?.created_at || user?.created_at || null,
      updated_at: org?.updated_at || null,
    };
  },

  /**
   * Fetch dashboard analytics for an organization
   */
  async getOrgDashboard(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/dashboard`);
      return res?.data || null;
    } catch {
      return null;
    }
  },

  /**
   * Update organization profile
   */
  async updateOrg(orgId, updateData) {
    const res = await apiClient.patch(`/organizations/${orgId}`, updateData);
    return res?.data || res;
  },

  /**
   * Fetch reviews for an organization
   */
  async getReviews(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/reviews`);
      return res?.data || [];
    } catch {
      return [];
    }
  },

  /**
   * Campaigns CRUD
   */
  async getCampaigns(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/campaigns`);
      return res?.data || [];
    } catch {
      return [];
    }
  },

  async createCampaign(orgId, data) {
    const res = await apiClient.post(`/organizations/${orgId}/campaigns`, data);
    return res?.data || res;
  },

  async deleteCampaign(orgId, campaignId) {
    return await apiClient.delete(`/organizations/${orgId}/campaigns/${campaignId}`);
  },

  /**
   * Achievements CRUD
   */
  async getAchievements(orgId) {
    try {
      const res = await apiClient.get(`/organizations/${orgId}/achievements`);
      return res?.data || [];
    } catch {
      return [];
    }
  },

  async createAchievement(orgId, data) {
    const res = await apiClient.post(`/organizations/${orgId}/achievements`, data);
    return res?.data || res;
  },

  async deleteAchievement(orgId, achId) {
    return await apiClient.delete(`/organizations/${orgId}/achievements/${achId}`);
  },

  /**
   * Content Posts
   */
  async getContentPosts(authorId) {
    try {
      const res = await apiClient.get(`/posts/user/${authorId}`);
      return res?.data?.items || res?.data || [];
    } catch {
      return [];
    }
  },

  async createContentPost(data) {
    const res = await apiClient.post('/posts', data);
    return res?.data || res;
  },
};

export default organizationsApi;
