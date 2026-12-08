package com.superiorstudent.app.feature.market.ui

import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.core.content.res.ResourcesCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.gms.tasks.Tasks
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.ListenerRegistration
import com.superiorstudent.app.R
import com.superiorstudent.app.feature.market.data.MarketConfig
import com.superiorstudent.app.feature.market.data.MarketConfigCachePolicy
import com.superiorstudent.app.feature.market.data.MarketConfigProvider
import com.superiorstudent.app.feature.market.data.MarketConverters
import com.superiorstudent.app.feature.market.data.MarketErrorMapper
import com.superiorstudent.app.feature.market.data.MarketFeedCacheStore
import com.superiorstudent.app.feature.market.data.MarketModerationStatus
import com.superiorstudent.app.feature.market.data.MarketOffer
import com.superiorstudent.app.feature.market.data.MarketOfferStatus
import com.superiorstudent.app.feature.market.data.MarketPriceType
import com.superiorstudent.app.feature.market.data.MarketProfile
import com.superiorstudent.app.feature.market.data.MarketQueryBuilders
import com.superiorstudent.app.feature.market.data.MarketRankingScorer
import com.superiorstudent.app.feature.market.data.MarketRepository
import com.superiorstudent.app.feature.market.data.MarketUserStats
import com.superiorstudent.app.ui.AppThemePreferences
import java.util.Date
import kotlin.math.min

/** Native Offers feed backed by live, rule-aware Firestore queries. */
class MarketOffersActivity : AppCompatActivity() {
    private lateinit var root: FrameLayout
    private lateinit var searchRow: LinearLayout
    private lateinit var searchInput: EditText
    private lateinit var list: LinearLayout
    private lateinit var scroll: ScrollView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var emptyState: TextView
    private lateinit var categoryChips: Map<String, TextView>
    private var selectedCategory = "All"
    private var selectedSort = MarketOfferSort.REFERENCE_ORDER
    private var searchVisible = false
    private var liveOffers: List<MarketOfferPreview> = emptyList()
    private val loadedOffers = mutableListOf<MarketOffer>()
    private val sellerStats = mutableMapOf<String, MarketUserStats>()
    private var currentMarketProfile: MarketProfile? = null
    private var marketProfileLoaded = false
    private var currentMarketConfig: MarketConfig? = null
    private var lastOfferDocument: DocumentSnapshot? = null
    private var hasMoreOffers = true
    private var loadingMoreOffers = false
    private var loadingOffers = true
    private var loadError: String? = null
    private var showingCachedFeed = false
    private var feedSyncStartedAtMillis: Long? = null
    private val feedCache by lazy { MarketFeedCacheStore(applicationContext) }
    private val marketRepository by lazy { MarketRepository() }
    private var loadGeneration = 0
    private val feedPageSize = MarketQueryBuilders.DEFAULT_PAGE_SIZE
    private var publicOffersListener: ListenerRegistration? = null
    private val liveWindowOfferIds = linkedSetOf<String>()
    private val sellerStatsLoadsInFlight = linkedSetOf<String>()

    override fun onCreate(savedInstanceState: Bundle?) {
        AppThemePreferences.applyToApp(this)
        super.onCreate(savedInstanceState)
        root = FrameLayout(this).apply {
            setBackgroundColor(color(R.color.market_bg))
            clipToPadding = false
        }
        window.statusBarColor = color(R.color.market_bg)
        window.navigationBarColor = color(R.color.market_bg)
        setContentView(root)

        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(content, FrameLayout.LayoutParams(-1, -1))
        content.addView(buildHeader(), LinearLayout.LayoutParams(-1, dp(40)).apply {
            topMargin = dp(8); marginStart = dp(16); marginEnd = dp(16)
        })
        searchRow = buildSearchRow().apply { visibility = View.GONE }
        content.addView(searchRow, LinearLayout.LayoutParams(-1, dp(42)).apply {
            topMargin = dp(6); marginStart = dp(16); marginEnd = dp(16)
        })
        content.addView(buildTabs(), LinearLayout.LayoutParams(-1, dp(52)).apply {
            topMargin = dp(6); marginStart = dp(16); marginEnd = dp(16)
        })
        content.addView(buildCategoryRow(), LinearLayout.LayoutParams(-1, dp(38)).apply {
            topMargin = dp(12)
        })

        val panel = FrameLayout(this)
        content.addView(panel, LinearLayout.LayoutParams(-1, 0, 1f).apply { topMargin = dp(12) })
        swipeRefresh = SwipeRefreshLayout(this).apply {
            setColorSchemeColors(color(R.color.market_match_ink))
            setOnRefreshListener { loadOffers(reset = true) }
        }
        panel.addView(swipeRefresh, FrameLayout.LayoutParams(-1, -1))
        scroll = ScrollView(this).apply {
            clipToPadding = false; isFillViewport = false; overScrollMode = View.OVER_SCROLL_NEVER
        }
        scroll.setOnScrollChangeListener { _, _, scrollY, _, oldScrollY ->
            val child = scroll.getChildAt(0)
            if (scrollY > oldScrollY && child != null &&
                scrollY + scroll.height >= child.height - dp(220)
            ) loadOffers(reset = false)
        }
        swipeRefresh.addView(scroll, ViewGroup.LayoutParams(-1, -1))
        list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), 0, dp(16), dp(100))
        }
        scroll.addView(list, FrameLayout.LayoutParams(-1, -2))
        emptyState = makeText("No offers found\\nTry another category or search term.", 14f, false, color(R.color.market_ink2)).apply {
            gravity = Gravity.CENTER; visibility = View.GONE
            setPadding(dp(24), dp(24), dp(24), dp(24))
        }
        panel.addView(emptyState, FrameLayout.LayoutParams(-1, -2, Gravity.CENTER))

        val fab = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            setPadding(dp(20), 0, dp(20), 0)
            background = rounded(color(R.color.market_match), 99f)
            elevation = dp(8).toFloat(); isClickable = true; isFocusable = true
            addView(OfferIconView(this@MarketOffersActivity, OfferIcon.PLUS, color(R.color.market_match_ink)),
                LinearLayout.LayoutParams(dp(20), dp(20)).apply { marginEnd = dp(8) })
            addView(makeText("Post an offer", 14f, true, color(R.color.market_match_ink)))
        }
        fab.setOnClickListener { startActivity(Intent(this, MarketPostOfferActivity::class.java)) }
        root.addView(fab, FrameLayout.LayoutParams(-2, dp(52), Gravity.BOTTOM or Gravity.END).apply {
            marginEnd = dp(16); bottomMargin = dp(22)
        })

        applyWindowInsets()
        wireActions()
        updateCategoryChips()
        renderOffers()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { if (searchVisible) closeSearch() else finish() }
        })
    }

    private fun buildHeader(): View {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        }
        row.addView(iconButton(OfferIcon.BACK, "Back", 40) { finish() })
        val titleColumn = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_VERTICAL
        }
        titleColumn.addView(makeText("Market", 20f, true, color(R.color.market_ink)).apply {
            letterSpacing = -0.02f
        })
        titleColumn.addView(makeText("Help each other on campus", 12f, false, color(R.color.market_ink2)))
        row.addView(titleColumn, LinearLayout.LayoutParams(0, -2, 1f).apply {
            marginStart = dp(12); marginEnd = dp(8)
        })
        row.addView(iconButton(OfferIcon.SEARCH, "Search offers", 40) {
            if (searchVisible) closeSearch() else openSearch()
        }, LinearLayout.LayoutParams(dp(40), dp(40)).apply { marginEnd = dp(10) })
        val menu = FrameLayout(this).apply {
            background = rounded(color(R.color.market_card), 14f, color(R.color.market_line))
            isClickable = true; isFocusable = true; contentDescription = "Market menu"
        }
        menu.addView(OfferIconView(this, OfferIcon.MORE, color(R.color.market_ink)),
            FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER))
        menu.addView(View(this).apply { background = rounded(color(R.color.market_menu_dot), 99f) },
            FrameLayout.LayoutParams(dp(8), dp(8), Gravity.TOP or Gravity.END).apply {
                topMargin = dp(7); marginEnd = dp(7)
            })
        menu.setOnClickListener { showMenu(menu) }
        row.addView(menu, LinearLayout.LayoutParams(dp(40), dp(40)))
        return row
    }

    private fun buildSearchRow(): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            background = rounded(color(R.color.market_card), 16f, color(R.color.market_line))
            setPadding(dp(10), 0, dp(8), 0)
        }
        row.addView(OfferIconView(this, OfferIcon.SEARCH, color(R.color.market_ink2)),
            LinearLayout.LayoutParams(dp(18), dp(18)).apply { marginEnd = dp(8) })
        searchInput = EditText(this).apply {
            setSingleLine(true); textSize = 12f; typeface = font(false)
            setTextColor(color(R.color.market_ink)); setHintTextColor(color(R.color.market_ink2))
            hint = "Search offers"; background = null
            imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH
            inputType = android.text.InputType.TYPE_CLASS_TEXT; setPadding(0, 0, 0, 0)
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) { renderOffers() }
                override fun afterTextChanged(s: Editable?) = Unit
            })
        }
        row.addView(searchInput, LinearLayout.LayoutParams(0, -1, 1f))
        row.addView(makeText("×", 22f, false, color(R.color.market_ink2)).apply {
            gravity = Gravity.CENTER; setOnClickListener { closeSearch() }
        }, LinearLayout.LayoutParams(dp(28), -1))
        return row
    }

    private fun buildTabs(): View {
        val outer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(5), dp(5), dp(5), dp(5))
            background = rounded(color(R.color.market_card), 20f, color(R.color.market_line))
        }
        outer.addView(makeText("Requests", 13f, true, color(R.color.market_ink2)).apply {
            gravity = Gravity.CENTER
            setOnClickListener { finish() }
        }, LinearLayout.LayoutParams(0, -1, 1f))
        outer.addView(makeText("Offers", 13f, true, color(R.color.market_segment_ink)).apply {
            gravity = Gravity.CENTER; background = rounded(color(R.color.market_segment), 15f)
        }, LinearLayout.LayoutParams(0, -1, 1f))
        return outer
    }

    private fun buildCategoryRow(): View {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(16), 0, dp(16), 0)
        }
        val scroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false; overScrollMode = View.OVER_SCROLL_NEVER; clipToPadding = false
        }
        val chips = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        }
        val labels = listOf("All", "Notes", "Tutoring", "Design", "Typing")
        val mapped = linkedMapOf<String, TextView>()
        labels.forEachIndexed { index, category ->
            val chip = makeText(category, 12.5f, true, color(R.color.market_ink)).apply {
                gravity = Gravity.CENTER
                setPadding(dp(14), dp(8), dp(14), dp(8))
                background = rounded(color(R.color.market_card), 99f, color(R.color.market_line))
                setOnClickListener {
                    selectedCategory = category
                    loadedOffers.clear()
                    sellerStats.clear()
                    liveOffers = emptyList()
                    updateCategoryChips()
                    loadOffers(reset = true)
                }
            }
            val params = LinearLayout.LayoutParams(-2, dp(38))
            if (index > 0) params.marginStart = dp(8)
            chips.addView(chip, params)
            mapped[category] = chip
        }
        categoryChips = mapped
        scroll.addView(chips, FrameLayout.LayoutParams(-2, -1))
        row.addView(scroll, LinearLayout.LayoutParams(0, -1, 1f))
        row.addView(iconButton(OfferIcon.FILTER, "Sort offers", 38) { showSortDialog() },
            LinearLayout.LayoutParams(dp(38), dp(38)).apply { marginStart = dp(8) })
        return row
    }

    private fun updateCategoryChips() {
        categoryChips.forEach { (category, chip) ->
            val selected = category == selectedCategory
            chip.background = rounded(
                color(if (selected) R.color.market_segment else R.color.market_card),
                99f,
                if (selected) null else color(R.color.market_line)
            )
            chip.setTextColor(color(if (selected) R.color.market_segment_ink else R.color.market_ink))
        }
    }

    private fun iconButton(icon: OfferIcon, label: String, size: Int, action: () -> Unit): View =
        FrameLayout(this).apply {
            background = rounded(color(R.color.market_card), 14f, color(R.color.market_line))
            isClickable = true; isFocusable = true; contentDescription = label
            val iconSize = if (icon == OfferIcon.FILTER) 18 else 20
            addView(OfferIconView(this@MarketOffersActivity, icon, color(R.color.market_ink)),
                FrameLayout.LayoutParams(dp(iconSize), dp(iconSize), Gravity.CENTER))
            setOnClickListener { action() }
        }.also { it.layoutParams = ViewGroup.LayoutParams(dp(size), dp(size)) }

    private fun applyWindowInsets() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !AppThemePreferences.isNight(this@MarketOffersActivity)
            isAppearanceLightNavigationBars = !AppThemePreferences.isNight(this@MarketOffersActivity)
        }
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            insets
        }
        ViewCompat.requestApplyInsets(root)
    }

    private fun wireActions() {
        searchInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH) {
                (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
                    .hideSoftInputFromWindow(searchInput.windowToken, 0)
                true
            } else false
        }
    }

    private fun openSearch() {
        searchVisible = true; searchRow.visibility = View.VISIBLE; searchInput.requestFocus()
        searchInput.post {
            (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
                .showSoftInput(searchInput, InputMethodManager.SHOW_IMPLICIT)
        }
    }

    private fun closeSearch() {
        searchVisible = false; searchInput.setText(""); searchRow.visibility = View.GONE
        (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
            .hideSoftInputFromWindow(searchInput.windowToken, 0)
        renderOffers()
    }

    private fun openOfferDetail(offer: MarketOfferPreview) {
        startActivity(Intent(this, MarketOfferDetailActivity::class.java).apply {
            putExtra(MarketOfferDetailActivity.EXTRA_ID, offer.id)
            putExtra(MarketOfferDetailActivity.EXTRA_CATEGORY, offer.category)
            putExtra(MarketOfferDetailActivity.EXTRA_COURSE, offer.courseTag.orEmpty())
            putExtra(MarketOfferDetailActivity.EXTRA_TITLE, offer.title)
            putExtra(MarketOfferDetailActivity.EXTRA_DESCRIPTION, offer.description)
            putExtra(MarketOfferDetailActivity.EXTRA_PRICE_LABEL, offer.priceLabel)
            putExtra(MarketOfferDetailActivity.EXTRA_PRICE_VALUE, offer.priceValue ?: -1)
            putExtra(MarketOfferDetailActivity.EXTRA_SELLER, offer.sellerName)
            putExtra(MarketOfferDetailActivity.EXTRA_SELLER_ID, offer.sellerId)
            putExtra(MarketOfferDetailActivity.EXTRA_INITIALS, offer.initials)
            putExtra(MarketOfferDetailActivity.EXTRA_RATING, offer.rating)
            putExtra(MarketOfferDetailActivity.EXTRA_REVIEW_COUNT, offer.ratingCount)
            putExtra(MarketOfferDetailActivity.EXTRA_VERIFIED, offer.verifiedStudent)
            putExtra(MarketOfferDetailActivity.EXTRA_AVATAR_COLOR, offer.avatarColor)
        })
    }

    private fun openOfferConversation(offer: MarketOfferPreview) {
        marketRepository.openOfferConversation(offer.id).addOnCompleteListener { result ->
            if (isFinishing || isDestroyed) return@addOnCompleteListener
            if (!result.isSuccessful) {
                toast(result.exception?.localizedMessage ?: "A Market conversation could not be opened.")
                return@addOnCompleteListener
            }
            startActivity(Intent(this, MarketTaskChatActivity::class.java).apply {
                putExtra(MarketTaskChatActivity.EXTRA_CONVERSATION_ID, result.result)
                putExtra(MarketTaskChatActivity.EXTRA_HELPER_NAME, offer.sellerName)
                putExtra(MarketTaskChatActivity.EXTRA_TASK_TITLE, offer.title)
                putExtra(MarketTaskChatActivity.EXTRA_PRICE_PKR, offer.priceValue?.toInt() ?: 0)
            })
        }
    }

    private fun showMenu(anchor: View) {
        MarketMenuSheet.show(this) { item ->
            when (item.label) {
                "My tasks" -> startActivity(Intent(this, MarketMyTasksActivity::class.java))
                "My offers" -> startActivity(Intent(this, MarketMyOffersActivity::class.java))
                "Notices" -> startActivity(Intent(this, MarketNoticesActivity::class.java))
                "Help and safety" -> startActivity(Intent(this, MarketHelpActivity::class.java))
                "Market settings" -> startActivity(Intent(this, MarketSettingsActivity::class.java))
                else -> toast(item.feedbackMessage)
            }
        }
    }

    private fun showSortDialog() {
        val options = listOf(
            "Reference order" to MarketOfferSort.REFERENCE_ORDER,
            "Highest rated" to MarketOfferSort.HIGHEST_RATED,
            "Lowest price" to MarketOfferSort.LOWEST_PRICE
        )
        val selectedIndex = options.indexOfFirst { it.second == selectedSort }.coerceAtLeast(0)
        AlertDialog.Builder(this).setTitle("Sort offers")
            .setSingleChoiceItems(options.map { it.first }.toTypedArray(), selectedIndex) { dialog, which ->
                selectedSort = options[which].second
                loadOffers(reset = true)
                dialog.dismiss()
            }.setNegativeButton("Cancel", null).show()
    }

    override fun onStop() {
        stopPublicOffersFeedListener()
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        if (::list.isInitialized) loadOffers()
    }

    private fun loadOffers(reset: Boolean = true) {
        if (reset) {
            stopPublicOffersFeedListener()
            liveWindowOfferIds.clear()
        }
        val user = FirebaseAuth.getInstance().currentUser
        if (user == null || !user.isEmailVerified) {
            loadGeneration++
            loadedOffers.clear()
            sellerStats.clear()
            liveOffers = emptyList()
            currentMarketProfile = null
            marketProfileLoaded = false
            currentMarketConfig = null
            lastOfferDocument = null
            hasMoreOffers = false
            loadingOffers = false
            loadingMoreOffers = false
            showingCachedFeed = false
            feedSyncStartedAtMillis = null
            swipeRefresh.isRefreshing = false
            loadError = "Sign in with your verified student account to view live offers."
            renderOffers()
            return
        }

        if (!reset && (!hasMoreOffers || loadingMoreOffers || loadingOffers)) return
        val cacheSavedAt = if (reset && selectedCategory == "All") feedCache.offersSavedAtMillis() else null
        if (reset && loadedOffers.isEmpty() && liveOffers.isEmpty()) {
            val cachedProfile = feedCache.readProfile(user.uid)
            val cachedOffers = feedCache.readOffers()
            if (cachedProfile != null && cachedOffers.isNotEmpty()) {
                loadedOffers.addAll(cachedOffers)
                val cachedStats = feedCache.readStats()
                cachedOffers.map { it.sellerId }.distinct().forEach { sellerUid ->
                    cachedStats[sellerUid]?.let { sellerStats[sellerUid] = it }
                }
                currentMarketProfile = cachedProfile
            }
        }
        val useDeltaSync = reset && selectedCategory == "All" &&
            cacheSavedAt != null &&
            MarketConfigCachePolicy.isFresh(cacheSavedAt, System.currentTimeMillis()) &&
            loadedOffers.isNotEmpty()
        if (reset) {
            // Keep a lower-bound checkpoint from before profile/config/query requests so writes
            // occurring during refresh are not skipped by the next delta-sync round.
            feedSyncStartedAtMillis = if (selectedCategory == "All") System.currentTimeMillis() else null
        }
        val requestGeneration = if (reset) ++loadGeneration else loadGeneration
        val cursor = if (reset) null else lastOfferDocument
        if (reset) {
            // Keep the current cards visible while marking the refresh in-flight,
            // so the scroll listener cannot start a second request at the old cursor.
            loadingOffers = true
            loadingMoreOffers = false
            lastOfferDocument = null
            hasMoreOffers = true
            loadError = null
        } else {
            loadingMoreOffers = true
        }
        renderOffers()
        if (reset) restoreCachedOffersForDisplay(user.uid, requestGeneration)

        if (reset || !marketProfileLoaded) {
            marketRepository.loadCurrentMarketProfile()
                .addOnSuccessListener { profile ->
                    if (requestGeneration != loadGeneration) return@addOnSuccessListener
                    currentMarketProfile = profile
                    profile?.let { feedCache.saveProfile(it) }
                    marketProfileLoaded = true
                    loadFeedConfigAndPage(profile, reset, requestGeneration, cursor, useDeltaSync, cacheSavedAt)
                }
                .addOnFailureListener { failure ->
                    failOfferLoad(requestGeneration, failure)
                }
        } else {
            val profile = currentMarketProfile
            val config = currentMarketConfig
            if (config == null) {
                loadFeedConfigAndPage(profile, reset, requestGeneration, cursor, useDeltaSync, cacheSavedAt)
            } else {
                loadOfferPage(profile, config, reset, requestGeneration, cursor, useDeltaSync, cacheSavedAt)
            }
        }
    }

    private fun loadFeedConfigAndPage(
        profile: MarketProfile?,
        reset: Boolean,
        requestGeneration: Int,
        cursor: DocumentSnapshot?,
        useDeltaSync: Boolean,
        cacheSavedAt: Long?
    ) {
        MarketConfigProvider(this).loadForPublicFeed()
            .addOnSuccessListener { config ->
                if (requestGeneration != loadGeneration) return@addOnSuccessListener
                currentMarketConfig = config
                loadOfferPage(profile, config, reset, requestGeneration, cursor, useDeltaSync, cacheSavedAt)
            }
            .addOnFailureListener { failure ->
                failOfferLoad(requestGeneration, failure)
            }
    }

    private fun loadOfferPage(
        profile: MarketProfile?,
        config: MarketConfig,
        reset: Boolean,
        requestGeneration: Int,
        cursor: DocumentSnapshot?,
        useDeltaSync: Boolean,
        cacheSavedAt: Long?
    ) {
        if (useDeltaSync && cacheSavedAt != null) {
            val sinceMillis = (cacheSavedAt - MarketConfigCachePolicy.FEED_SYNC_CLOCK_SKEW_BUFFER_MILLIS)
                .coerceAtLeast(0L)
            loadChangedOffersSince(profile, config, requestGeneration, Timestamp(Date(sinceMillis)))
            return
        }
        val category = selectedCategory.takeIf { it != "All" }
        marketRepository.loadPublicOffersPage(
            category = category,
            pinnedFirst = true,
            pageSize = feedPageSize,
            startAfter = cursor
        ).addOnSuccessListener { snapshot ->
                if (requestGeneration != loadGeneration) return@addOnSuccessListener
                val pageDocuments = snapshot.documents
                val blocked = profile?.blockedUids?.toSet().orEmpty()
                val now = System.currentTimeMillis()
                val pageOffers = pageDocuments.mapNotNull { MarketConverters.offer(it) }
                    .filter {
                        it.status == MarketOfferStatus.ACTIVE &&
                            it.moderation == MarketModerationStatus.OK &&
                            it.reportCount < config.limits.reportsToHide &&
                            it.expiresAt.toDate().time > now &&
                            it.sellerId !in blocked
                    }

                val alreadyLoadedSellerIds = if (reset) emptySet() else sellerStats.keys
                val sellerIds = pageOffers.map { it.sellerId }.distinct()
                    .filterNot { it in alreadyLoadedSellerIds }
                if (sellerIds.isEmpty()) {
                    finishOfferPage(profile, config, reset, requestGeneration, cursor, pageDocuments, pageOffers, emptyMap())
                    return@addOnSuccessListener
                }

                val repository = marketRepository
                val statsTasks = sellerIds.map { sellerUid -> repository.loadPublicUserStats(sellerUid) }
                Tasks.whenAllSuccess<MarketUserStats?>(statsTasks)
                    .addOnSuccessListener statsComplete@ { results ->
                        if (requestGeneration != loadGeneration) return@statsComplete
                        val pageStats = linkedMapOf<String, MarketUserStats>()
                        sellerIds.zip(results).forEach { (uid, stats) ->
                            if (stats != null) pageStats[uid] = stats
                        }
                        finishOfferPage(
                            profile, config, reset, requestGeneration, cursor,
                            pageDocuments, pageOffers, pageStats
                        )
                    }
                    .addOnFailureListener statsFailed@ { failure ->
                        if (requestGeneration != loadGeneration) return@statsFailed
                        failOfferLoad(requestGeneration, failure)
                    }
            }
            .addOnFailureListener { failure ->
                failOfferLoad(requestGeneration, failure)
            }
    }

    private fun loadChangedOffersSince(
        profile: MarketProfile?,
        config: MarketConfig,
        requestGeneration: Int,
        since: Timestamp
    ) {
        val changedDocuments = mutableListOf<DocumentSnapshot>()
        fun fetchChangedPage(cursor: DocumentSnapshot?) {
            if (requestGeneration != loadGeneration) return
            marketRepository.loadPublicOffersChangedSince(
                since = since,
                pageSize = MarketQueryBuilders.MAX_DELTA_PAGE_SIZE,
                startAfter = cursor
            ).addOnSuccessListener deltaPageLoaded@ { snapshot ->
                    if (requestGeneration != loadGeneration) return@deltaPageLoaded
                    changedDocuments.addAll(snapshot.documents)
                    if (snapshot.documents.size == MarketQueryBuilders.MAX_DELTA_PAGE_SIZE) {
                        fetchChangedPage(snapshot.documents.last())
                        return@deltaPageLoaded
                    }

                    val changedIds = changedDocuments.mapTo(HashSet()) { it.id }
                    loadedOffers.removeAll { it.id in changedIds }
                    val blocked = profile?.blockedUids?.toSet().orEmpty()
                    val now = System.currentTimeMillis()
                    val updatedOffers = changedDocuments.mapNotNull { MarketConverters.offer(it) }
                        .filter {
                            it.status == MarketOfferStatus.ACTIVE &&
                                it.moderation == MarketModerationStatus.OK &&
                                it.reportCount < config.limits.reportsToHide &&
                                it.expiresAt.toDate().time > now &&
                                it.sellerId !in blocked
                        }
                    loadedOffers.addAll(updatedOffers)
                    val sellerIds = updatedOffers.map { it.sellerId }.distinct()
                    if (sellerIds.isEmpty()) {
                        finishChangedOffers(profile, config, requestGeneration, emptyMap())
                        return@deltaPageLoaded
                    }
                    val repository = MarketRepository()
                    val tasks = sellerIds.map { sellerUid -> repository.loadPublicUserStats(sellerUid) }
                    Tasks.whenAllSuccess<MarketUserStats?>(tasks)
                        .addOnSuccessListener statsLoaded@ { results ->
                            if (requestGeneration != loadGeneration) return@statsLoaded
                            val stats = linkedMapOf<String, MarketUserStats>()
                            sellerIds.zip(results).forEach { (uid, item) ->
                                if (item != null) stats[uid] = item
                            }
                            finishChangedOffers(profile, config, requestGeneration, stats)
                        }
                        .addOnFailureListener statsFailed@ { failure ->
                            if (requestGeneration != loadGeneration) return@statsFailed
                            failOfferLoad(requestGeneration, failure)
                        }
                }
                .addOnFailureListener deltaPageFailed@ { failure ->
                    if (requestGeneration != loadGeneration) return@deltaPageFailed
                    failOfferLoad(requestGeneration, failure)
                }
        }
        fetchChangedPage(null)
    }

    private fun finishChangedOffers(
        profile: MarketProfile?,
        config: MarketConfig,
        requestGeneration: Int,
        changedStats: Map<String, MarketUserStats>
    ) {
        if (requestGeneration != loadGeneration) return
        sellerStats.putAll(changedStats)
        val now = System.currentTimeMillis()
        val blocked = profile?.blockedUids?.toSet().orEmpty()
        loadedOffers.removeAll {
            it.status != MarketOfferStatus.ACTIVE ||
                it.moderation != MarketModerationStatus.OK ||
                it.reportCount >= config.limits.reportsToHide ||
                it.expiresAt.toDate().time <= now ||
                it.sellerId in blocked
        }
        val cacheOffers = loadedOffers.sortedWith(
            compareByDescending<MarketOffer> { it.pinned }
                .thenByDescending { it.renewedAt.seconds }
                .thenByDescending { it.createdAt.seconds }
        )
        feedCache.saveOffers(cacheOffers, feedSyncStartedAtMillis ?: System.currentTimeMillis())
        feedCache.saveStats(sellerStats.values)
        lastOfferDocument = null
        hasMoreOffers = true
        currentMarketProfile = profile
        currentMarketConfig = config
        showingCachedFeed = false
        loadingOffers = false
        loadingMoreOffers = false
        loadError = null
        swipeRefresh.isRefreshing = false
        rebuildOfferPreviews(profile, config)
        renderOffers()
        attachPublicOffersFeedListener(profile, config, requestGeneration)
        maybeFillOfferViewport()
    }

    private fun finishOfferPage(
        profile: MarketProfile?,
        config: MarketConfig,
        reset: Boolean,
        requestGeneration: Int,
        cursor: DocumentSnapshot?,
        pageDocuments: List<DocumentSnapshot>,
        pageOffers: List<MarketOffer>,
        pageStats: Map<String, MarketUserStats>
    ) {
        if (requestGeneration != loadGeneration) return
        if (reset) {
            loadedOffers.clear()
            sellerStats.clear()
        }
        val knownIds = loadedOffers.mapTo(HashSet()) { it.id }
        pageOffers.filterNot { it.id in knownIds }.forEach(loadedOffers::add)
        sellerStats.putAll(pageStats)
        if (pageDocuments.isNotEmpty()) lastOfferDocument = pageDocuments.last()
        else if (reset) lastOfferDocument = null
        hasMoreOffers = pageDocuments.size == feedPageSize
        currentMarketProfile = profile
        marketProfileLoaded = true
        currentMarketConfig = config
        loadingOffers = false
        loadingMoreOffers = false
        loadError = null
        swipeRefresh.isRefreshing = false
        rebuildOfferPreviews(profile, config)
        if (selectedCategory == "All") {
            val syncAt = if (reset) feedSyncStartedAtMillis ?: System.currentTimeMillis()
                else feedCache.offersSavedAtMillis()
            feedCache.saveOffers(loadedOffers, syncAt)
            feedCache.saveStats(sellerStats.values)
        }
        showingCachedFeed = false
        renderOffers()
        if (reset) attachPublicOffersFeedListener(profile, config, requestGeneration)
        maybeFillOfferViewport()
    }

    /**
     * Keeps the public Offers page live while this screen is visible. New active offers
     * are merged for their seller and all other verified students. The prior live window
     * is reconciled so paused, removed, hidden or displaced offers do not remain stale.
     */
    private fun attachPublicOffersFeedListener(
        profile: MarketProfile?,
        config: MarketConfig,
        requestGeneration: Int
    ) {
        stopPublicOffersFeedListener()
        val category = selectedCategory.takeIf { it != "All" }
        publicOffersListener = marketRepository.listenPublicOffersPage(
            category = category,
            pinnedFirst = true,
            pageSize = feedPageSize
        ) { snapshot, error ->
            if (isFinishing || isDestroyed || requestGeneration != loadGeneration) {
                return@listenPublicOffersPage
            }
            if (error != null) {
                if (liveOffers.isEmpty()) {
                    loadError = MarketErrorMapper.map(error).message
                    renderOffers()
                }
                return@listenPublicOffersPage
            }
            val currentSnapshot = snapshot ?: return@listenPublicOffersPage
            val currentWindowIds = currentSnapshot.documents.mapTo(linkedSetOf()) { it.id }
            val previousWindowIds = liveWindowOfferIds.toSet()
            loadedOffers.removeAll { it.id in previousWindowIds && it.id !in currentWindowIds }

            val blocked = profile?.blockedUids?.toSet().orEmpty()
            val now = System.currentTimeMillis()
            val visibleOffers = currentSnapshot.documents.mapNotNull(MarketConverters::offer)
                .filter {
                    it.status == MarketOfferStatus.ACTIVE &&
                        it.moderation == MarketModerationStatus.OK &&
                        it.reportCount < config.limits.reportsToHide &&
                        it.expiresAt.toDate().time > now &&
                        it.sellerId !in blocked
                }
            visibleOffers.forEach { updatedOffer ->
                val existingIndex = loadedOffers.indexOfFirst { it.id == updatedOffer.id }
                if (existingIndex >= 0) loadedOffers[existingIndex] = updatedOffer
                else loadedOffers.add(updatedOffer)
            }

            liveWindowOfferIds.clear()
            liveWindowOfferIds.addAll(currentWindowIds)
            if (currentSnapshot.documents.isNotEmpty()) {
                lastOfferDocument = currentSnapshot.documents.last()
            } else {
                lastOfferDocument = null
            }
            hasMoreOffers = currentSnapshot.documents.size == feedPageSize

            if (selectedCategory == "All") {
                val cacheOffers = loadedOffers.sortedWith(
                    compareByDescending<MarketOffer> { it.pinned }
                        .thenByDescending { it.renewedAt.seconds }
                        .thenByDescending { it.createdAt.seconds }
                )
                feedCache.saveOffers(cacheOffers, System.currentTimeMillis())
                feedCache.saveStats(sellerStats.values)
            }
            currentMarketProfile = profile
            currentMarketConfig = config
            showingCachedFeed = false
            loadError = null

            val sellerIdsToLoad = visibleOffers.map { it.sellerId }.distinct()
                .filter { it !in sellerStats && it !in sellerStatsLoadsInFlight }
            if (sellerIdsToLoad.isEmpty()) {
                rebuildOfferPreviews(profile, config)
                renderOffers()
                return@listenPublicOffersPage
            }

            sellerStatsLoadsInFlight.addAll(sellerIdsToLoad)
            val statsTasks = sellerIdsToLoad.map { sellerUid ->
                marketRepository.loadPublicUserStats(sellerUid)
            }
            Tasks.whenAllSuccess<MarketUserStats?>(statsTasks)
                .addOnSuccessListener statsLoaded@ { results ->
                    if (requestGeneration != loadGeneration || isFinishing || isDestroyed) {
                        sellerStatsLoadsInFlight.removeAll(sellerIdsToLoad.toSet())
                        return@statsLoaded
                    }
                    sellerStatsLoadsInFlight.removeAll(sellerIdsToLoad.toSet())
                    sellerIdsToLoad.zip(results).forEach { (uid, stats) ->
                        if (stats != null) sellerStats[uid] = stats
                    }
                    if (selectedCategory == "All") {
                        feedCache.saveStats(sellerStats.values)
                    }
                    rebuildOfferPreviews(profile, config)
                    renderOffers()
                }
                .addOnFailureListener {
                    sellerStatsLoadsInFlight.removeAll(sellerIdsToLoad.toSet())
                    // Seller ratings are supplementary; new public offer cards remain visible.
                    rebuildOfferPreviews(profile, config)
                    renderOffers()
                }
        }
    }

    private fun stopPublicOffersFeedListener() {
        publicOffersListener?.remove()
        publicOffersListener = null
        sellerStatsLoadsInFlight.clear()
    }

    private fun restoreCachedOffersForDisplay(uid: String, requestGeneration: Int) {
        if (liveOffers.isNotEmpty()) return
        val profile = currentMarketProfile ?: feedCache.readProfile(uid) ?: return
        if (loadedOffers.isEmpty()) loadedOffers.addAll(feedCache.readOffers())
        if (loadedOffers.isEmpty()) return
        val cachedStats = feedCache.readStats()
        loadedOffers.map { it.sellerId }.distinct().forEach { sellerUid ->
            if (sellerUid !in sellerStats) cachedStats[sellerUid]?.let { sellerStats[sellerUid] = it }
        }
        currentMarketProfile = profile
        MarketConfigProvider(this).load()
            .addOnSuccessListener cacheConfigLoaded@ { config ->
                if (requestGeneration != loadGeneration || liveOffers.isNotEmpty() || loadedOffers.isEmpty()) {
                    return@cacheConfigLoaded
                }
                if (config == null) return@cacheConfigLoaded
                currentMarketConfig = config
                rebuildOfferPreviews(profile, config)
                showingCachedFeed = liveOffers.isNotEmpty()
                renderOffers()
            }
            .addOnFailureListener {
                // The normal refresh failure will surface the error without discarding saved cards.
            }
    }

    private fun rebuildOfferPreviews(profile: MarketProfile?, config: MarketConfig) {
        val now = System.currentTimeMillis()
        val blocked = profile?.blockedUids?.toSet().orEmpty()
        val skills = profile?.skillTags.orEmpty()
        val eligible = loadedOffers.filter {
            it.status == MarketOfferStatus.ACTIVE &&
                it.moderation == MarketModerationStatus.OK &&
                it.reportCount < config.limits.reportsToHide &&
                it.expiresAt.toDate().time > now &&
                it.sellerId !in blocked
        }
        val signals = eligible.map { offer ->
            val stats = sellerStats[offer.sellerId]
            val matchesSkills = skills.any { saved -> saved.equals(offer.category, ignoreCase = true) }
            val matchesCourse = offer.courseTag?.let { course ->
                skills.any { saved -> saved.equals(course, ignoreCase = true) }
            } ?: false
            MarketRankingScorer.OfferSignals(
                offer = offer,
                ratingSum = stats?.ratingSum ?: 0.0,
                ratingCount = stats?.ratingCount ?: 0,
                matchesSkillTags = matchesSkills,
                matchesCourse = matchesCourse
            )
        }
        val ordered = MarketRankingScorer.rankOffers(signals, config.rankWeights, now)
        var pinnedCount = 0
        liveOffers = ordered.filter { signal ->
            if (!signal.offer.pinned) true
            else if (pinnedCount < 3) {
                pinnedCount++
                true
            } else false
        }.mapIndexed { index, signal ->
            toPreview(signal.offer, index, sellerStats[signal.offer.sellerId])
        }
    }

    private fun maybeFillOfferViewport() {
        scroll.post {
            val child = scroll.getChildAt(0) ?: return@post
            if (hasMoreOffers && !loadingOffers && !loadingMoreOffers &&
                child.height <= scroll.height + dp(120)
            ) loadOffers(reset = false)
        }
    }

    private fun failOfferLoad(requestGeneration: Int, failure: Exception) {
        if (requestGeneration != loadGeneration) return
        loadingOffers = false
        loadingMoreOffers = false
        swipeRefresh.isRefreshing = false
        loadError = MarketErrorMapper.map(failure).message
        renderOffers()
    }

    private fun toPreview(offer: MarketOffer, order: Int, stats: MarketUserStats?): MarketOfferPreview {
        val numericPrice = offer.priceAmount?.takeIf {
            it.isFinite() && it >= 0.0 && it <= Int.MAX_VALUE.toDouble()
        }?.toInt()
        val priceLabel = when (offer.priceType) {
            MarketPriceType.FREE -> "Free"
            MarketPriceType.SWAP -> "Swap"
            MarketPriceType.AMOUNT -> "Rs. " + (offer.priceAmount?.let {
                if (it % 1.0 == 0.0) it.toLong().toString() else it.toString()
            } ?: "—")
        }
        val avatarColor = when (offer.category.lowercase()) {
            "notes", "books" -> R.color.market_lav
            "typing" -> R.color.market_peach
            "tutoring", "coding" -> R.color.market_sky
            else -> R.color.market_mint
        }
        return MarketOfferPreview(
            id = offer.id,
            category = offer.category,
            title = offer.title,
            description = offer.description,
            priceLabel = priceLabel,
            priceValue = numericPrice,
            sellerName = offer.sellerName,
            initials = offer.sellerInitials,
            rating = if (stats != null && stats.ratingCount > 0) {
                (stats.ratingSum / stats.ratingCount).coerceIn(0.0, 5.0)
            } else 0.0,
            ratingCount = stats?.ratingCount ?: 0,
            verifiedStudent = false,
            avatarColor = avatarColor,
            recencyOrder = order,
            courseTag = offer.courseTag,
            sellerId = offer.sellerId
        )
    }

    private fun renderOffers() {
        if (!::list.isInitialized) return
        list.removeAllViews()
        if (loadingOffers && liveOffers.isEmpty()) {
            emptyState.text = "Loading live offers…"
            emptyState.visibility = View.VISIBLE
            return
        }

        val shown = MarketOffersUiPolicy.filterAndSort(
            liveOffers, selectedCategory, searchInput.text?.toString().orEmpty(), selectedSort
        )
        if (shown.isEmpty()) {
            emptyState.text = loadError ?: if (liveOffers.isEmpty()) {
                "No live offers yet. Post an offer to get started."
            } else {
                "No offers match this category or search. Try another filter."
            }
            emptyState.visibility = View.VISIBLE
            return
        }

        emptyState.visibility = View.GONE
        loadError?.let { error ->
            list.addView(makeText(
                if (showingCachedFeed) "Offline — showing saved offers. $error"
                else "Refresh failed. Previously loaded offers remain visible. $error",
                12f, false, color(R.color.market_ink2)
            ).apply {
                setPadding(dp(12), dp(10), dp(12), dp(10))
                background = rounded(color(R.color.market_card), 12f, color(R.color.market_line))
            }, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(10) })
        }
        shown.forEach { offer ->
            list.addView(buildOfferCard(offer), LinearLayout.LayoutParams(-1, -2).apply {
                bottomMargin = dp(10)
            })
        }
    }

    private fun buildOfferCard(offer: MarketOfferPreview): View {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(14), dp(14), dp(14))
            background = rounded(color(R.color.market_card), 22f, color(R.color.market_line))
            isClickable = true
            isFocusable = true
            contentDescription = "View offer: " + offer.title
            setOnClickListener { openOfferDetail(offer) }
        }
        val sellerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        }
        sellerRow.addView(makeText(offer.initials, 13f, true, color(R.color.market_ink)).apply {
            gravity = Gravity.CENTER
            background = oval(color(offer.avatarColor))
        }, LinearLayout.LayoutParams(dp(38), dp(38)))
        val sellerInfo = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        sellerInfo.addView(makeText(offer.sellerName, 13f, true, color(R.color.market_ink)))
        val ratingRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        }
        if (offer.ratingCount > 0) {
            ratingRow.addView(OfferIconView(this, OfferIcon.STAR, 0xFFE8A100.toInt()),
                LinearLayout.LayoutParams(dp(13), dp(13)))
            val verified = if (offer.verifiedStudent) " · Verified student" else " · Student"
            ratingRow.addView(makeText(
                "%.1f".format(java.util.Locale.US, offer.rating) + " (" + offer.ratingCount + ")" + verified,
                12f, false, color(R.color.market_ink2)), LinearLayout.LayoutParams(-2, -2).apply {
                marginStart = dp(3)
            })
        } else {
            ratingRow.addView(makeText("No ratings yet · Student", 12f, false,
                color(R.color.market_ink2)))
        }
        sellerInfo.addView(ratingRow)
        sellerRow.addView(sellerInfo, LinearLayout.LayoutParams(0, -2, 1f).apply {
            marginStart = dp(10)
        })
        sellerRow.addView(makeText(offer.category, 12f, true, color(R.color.market_ink)).apply {
            gravity = Gravity.CENTER
            setPadding(dp(12), dp(6), dp(12), dp(6))
            background = rounded(color(categoryColor(offer.category)), 99f)
        }, LinearLayout.LayoutParams(-2, -2).apply { marginStart = dp(8) })
        card.addView(sellerRow, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(8) })

        card.addView(makeText(offer.title, 15f, true, color(R.color.market_ink)).apply {
            letterSpacing = -0.01f; setLineSpacing(dp(2).toFloat(), 1f)
        })
        card.addView(makeText(offer.description, 12f, false, color(R.color.market_ink2)).apply {
            setLineSpacing(dp(2).toFloat(), 1f)
        }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(3) })

        val footer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        }
        footer.addView(makeText(offer.priceLabel, 14f, true, color(R.color.market_ink)))
        footer.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f))
        val message = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            setPadding(dp(16), 0, dp(16), 0)
            background = rounded(color(R.color.market_message_bg), 12f)
            addView(OfferIconView(this@MarketOffersActivity, OfferIcon.MESSAGE, color(R.color.market_message_ink)),
                LinearLayout.LayoutParams(dp(16), dp(16)).apply { marginEnd = dp(6) })
            addView(makeText("Message", 13f, true, color(R.color.market_message_ink)))
            isClickable = true; isFocusable = true
            setOnClickListener { openOfferConversation(offer) }
        }
        footer.addView(message, LinearLayout.LayoutParams(-2, dp(34)))
        card.addView(footer, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(10) })
        return card
    }

    private fun makeText(value: String, size: Float, medium: Boolean, textColor: Int): TextView =
        TextView(this).apply {
            text = value; textSize = size; typeface = font(medium); setTextColor(textColor)
            includeFontPadding = false; gravity = Gravity.CENTER_VERTICAL
            if (size <= 12.5f) setLineSpacing(dp(2).toFloat(), 1f)
        }

    private fun font(medium: Boolean): Typeface =
        ResourcesCompat.getFont(this, if (medium) R.font.poppins_medium else R.font.poppins)
            ?: Typeface.create(if (medium) "sans-serif-medium" else "sans-serif", Typeface.NORMAL)

    private fun rounded(fill: Int, radius: Float, stroke: Int? = null) = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE; cornerRadius = dp(radius).toFloat(); setColor(fill)
        stroke?.let { setStroke(dp(1), it) }
    }
    private fun oval(fill: Int) = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(fill) }
    private fun categoryColor(category: String) = when (category) {
        "Notes" -> R.color.market_lav
        "Typing" -> R.color.market_peach
        else -> R.color.market_sky
    }
    private fun color(id: Int) = getColor(id)
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun dp(value: Float) = (value * resources.displayMetrics.density).toInt()
    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
}
