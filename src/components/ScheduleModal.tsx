import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Plus, Clock, Calendar as CalendarIcon, Trash2, Edit2, Power, Sun, CloudRain, Snowflake, Cloud, Star, Music, Volume2, VolumeX } from "lucide-react"
import { useGreenhouseStore } from "@/store/greenhouse"
import type { ScheduleRule, DayOfWeek, WeatherType, TimeOfDay, WindowsillType, BgMusicType } from "@/types"
import { DAY_NAMES } from "@/types"

const WEATHER_OPTIONS: { value: WeatherType | ""; label: string; icon: typeof Sun }[] = [
  { value: "", label: "不修改", icon: Sun },
  { value: "sunny", label: "晴天", icon: Sun },
  { value: "rainy", label: "雨天", icon: CloudRain },
  { value: "snowy", label: "雪天", icon: Snowflake },
  { value: "cloudy", label: "多云", icon: Cloud },
  { value: "starry", label: "星空", icon: Star },
]

const TIME_OPTIONS: { value: TimeOfDay | ""; label: string }[] = [
  { value: "", label: "不修改" },
  { value: "morning", label: "清晨" },
  { value: "afternoon", label: "午后" },
  { value: "evening", label: "傍晚" },
  { value: "night", label: "夜晚" },
]

const SILL_OPTIONS: { value: WindowsillType | ""; label: string }[] = [
  { value: "", label: "不修改" },
  { value: "wooden", label: "木窗台" },
  { value: "marble", label: "大理石" },
  { value: "brick", label: "砖墙" },
  { value: "concrete", label: "水泥" },
]

const MUSIC_OPTIONS: { value: BgMusicType | ""; label: string; icon: typeof Volume2 }[] = [
  { value: "", label: "不修改", icon: VolumeX },
  { value: "none", label: "关闭", icon: VolumeX },
  { value: "rain", label: "雨声", icon: CloudRain },
  { value: "forest", label: "森林", icon: Cloud },
  { value: "piano", label: "钢琴", icon: Music },
]

interface ScheduleModalProps {
  open: boolean
  onClose: () => void
}

export default function ScheduleModal({ open, onClose }: ScheduleModalProps) {
  const {
    scheduleRules,
    autoScheduleEnabled,
    setAutoScheduleEnabled,
    addScheduleRule,
    updateScheduleRule,
    deleteScheduleRule,
    toggleScheduleRule,
  } = useGreenhouseStore()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    days: [] as DayOfWeek[],
    time: "08:00",
    weather: "" as WeatherType | "",
    timeOfDay: "" as TimeOfDay | "",
    windowsill: "" as WindowsillType | "",
    bgMusic: "" as BgMusicType | "",
    priority: 5,
  })

  const resetForm = () => {
    setFormData({
      name: "",
      days: [],
      time: "08:00",
      weather: "",
      timeOfDay: "",
      windowsill: "",
      bgMusic: "",
      priority: 5,
    })
    setEditingId(null)
  }

  const handleAddClick = () => {
    resetForm()
    setShowForm(true)
  }

  const handleEditClick = (rule: ScheduleRule) => {
    setFormData({
      name: rule.name,
      days: [...rule.days],
      time: rule.time,
      weather: rule.environment.weather ?? "",
      timeOfDay: rule.environment.timeOfDay ?? "",
      windowsill: rule.environment.windowsill ?? "",
      bgMusic: rule.environment.bgMusic ?? "",
      priority: rule.priority,
    })
    setEditingId(rule.id)
    setShowForm(true)
  }

  const handleDayToggle = (day: DayOfWeek) => {
    setFormData((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day].sort(),
    }))
  }

  const handleSubmit = () => {
    if (!formData.name.trim()) return
    if (formData.days.length === 0) return

    const environment: Partial<{
      weather: WeatherType
      timeOfDay: TimeOfDay
      windowsill: WindowsillType
      bgMusic: BgMusicType
    }> = {}
    if (formData.weather) environment.weather = formData.weather
    if (formData.timeOfDay) environment.timeOfDay = formData.timeOfDay
    if (formData.windowsill) environment.windowsill = formData.windowsill
    if (formData.bgMusic) environment.bgMusic = formData.bgMusic

    if (Object.keys(environment).length === 0) return

    if (editingId) {
      updateScheduleRule(editingId, {
        name: formData.name,
        days: formData.days,
        time: formData.time,
        environment,
        priority: formData.priority,
      })
    } else {
      addScheduleRule({
        name: formData.name,
        enabled: true,
        days: formData.days,
        time: formData.time,
        environment,
        priority: formData.priority,
      })
    }

    setShowForm(false)
    resetForm()
  }

  const getEnvSummary = (rule: ScheduleRule) => {
    const parts: string[] = []
    if (rule.environment.weather) {
      const opt = WEATHER_OPTIONS.find((o) => o.value === rule.environment.weather)
      if (opt) parts.push(`天气:${opt.label}`)
    }
    if (rule.environment.timeOfDay) {
      const opt = TIME_OPTIONS.find((o) => o.value === rule.environment.timeOfDay)
      if (opt) parts.push(`时段:${opt.label}`)
    }
    if (rule.environment.windowsill) {
      const opt = SILL_OPTIONS.find((o) => o.value === rule.environment.windowsill)
      if (opt) parts.push(`窗台:${opt.label}`)
    }
    if (rule.environment.bgMusic) {
      const opt = MUSIC_OPTIONS.find((o) => o.value === rule.environment.bgMusic)
      if (opt) parts.push(`音乐:${opt.label}`)
    }
    return parts.join(" · ")
  }

  const getDaysSummary = (days: DayOfWeek[]) => {
    if (days.length === 7) return "每天"
    if (days.length === 0) return "无"
    const weekday = days.filter((d) => d >= 1 && d <= 5)
    const weekend = days.filter((d) => d === 0 || d === 6)
    if (weekday.length === 5 && weekend.length === 0) return "工作日"
    if (weekend.length === 2 && weekday.length === 0) return "周末"
    return days.map((d) => DAY_NAMES[d]).join(" ")
  }

  const sortedRules = [...scheduleRules].sort((a, b) => {
    if (a.time !== b.time) return a.time.localeCompare(b.time)
    return b.priority - a.priority
  })

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="w-full max-w-lg max-h-[85vh] rounded-2xl pixel-border flex flex-col overflow-hidden"
            style={{ backgroundColor: "#F5F0E8" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Clock size={20} className="text-green-600" />
                <h2
                  className="text-xl font-bold text-stone-700"
                  style={{ fontFamily: "'ZCOOL QingKe HuangYou', cursive" }}
                >
                  定时编排
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-stone-200 transition-colors"
              >
                <X size={20} className="text-stone-500" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div className="flex items-center gap-2">
                <Power size={16} className={autoScheduleEnabled ? "text-green-600" : "text-stone-400"} />
                <span className="text-sm text-stone-600">自动切换环境</span>
              </div>
              <button
                onClick={() => setAutoScheduleEnabled(!autoScheduleEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative ${
                  autoScheduleEnabled ? "bg-green-500" : "bg-stone-300"
                }`}
              >
                <motion.div
                  animate={{ x: autoScheduleEnabled ? 24 : 2 }}
                  className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow"
                />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {showForm ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">规则名称</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="例如：早晨唤醒"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">
                      <CalendarIcon size={14} className="inline mr-1" />
                      生效日期
                    </label>
                    <div className="flex gap-1.5 flex-wrap">
                      {([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((day) => (
                        <button
                          key={day}
                          onClick={() => handleDayToggle(day)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            formData.days.includes(day)
                              ? "bg-green-500 text-white"
                              : "bg-white text-stone-500 border border-stone-200 hover:border-green-300"
                          }`}
                        >
                          {DAY_NAMES[day]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">
                      <Clock size={14} className="inline mr-1" />
                      触发时间
                    </label>
                    <input
                      type="time"
                      value={formData.time}
                      onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-green-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">天气效果</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {WEATHER_OPTIONS.map((opt) => {
                        const Icon = opt.icon
                        return (
                          <button
                            key={opt.value || "none"}
                            onClick={() => setFormData({ ...formData, weather: opt.value as WeatherType | "" })}
                            className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs transition-all ${
                              formData.weather === opt.value
                                ? "bg-green-100 border-2 border-green-500 text-green-700"
                                : "bg-white border border-stone-200 text-stone-500 hover:border-green-300"
                            }`}
                          >
                            <Icon size={14} />
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">时段</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {TIME_OPTIONS.map((opt) => (
                        <button
                          key={opt.value || "none"}
                          onClick={() => setFormData({ ...formData, timeOfDay: opt.value as TimeOfDay | "" })}
                          className={`px-2 py-2 rounded-lg text-xs transition-all ${
                            formData.timeOfDay === opt.value
                              ? "bg-green-100 border-2 border-green-500 text-green-700"
                              : "bg-white border border-stone-200 text-stone-500 hover:border-green-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">窗台风格</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {SILL_OPTIONS.map((opt) => (
                        <button
                          key={opt.value || "none"}
                          onClick={() => setFormData({ ...formData, windowsill: opt.value as WindowsillType | "" })}
                          className={`px-2 py-2 rounded-lg text-xs transition-all ${
                            formData.windowsill === opt.value
                              ? "bg-green-100 border-2 border-green-500 text-green-700"
                              : "bg-white border border-stone-200 text-stone-500 hover:border-green-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">背景音乐</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {MUSIC_OPTIONS.map((opt) => {
                        const Icon = opt.icon
                        return (
                          <button
                            key={opt.value || "none"}
                            onClick={() => setFormData({ ...formData, bgMusic: opt.value as BgMusicType | "" })}
                            className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs transition-all ${
                              formData.bgMusic === opt.value
                                ? "bg-green-100 border-2 border-green-500 text-green-700"
                                : "bg-white border border-stone-200 text-stone-500 hover:border-green-300"
                            }`}
                          >
                            <Icon size={14} />
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-stone-500 mb-1.5 block">
                      优先级 <span className="text-stone-400 font-normal">（数字越大优先级越高）</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                        className="flex-1 accent-green-500"
                      />
                      <span className="text-sm font-bold text-green-600 w-8 text-center">
                        {formData.priority}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => {
                        setShowForm(false)
                        resetForm()
                      }}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSubmit}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white pixel-btn-primary transition-all"
                    >
                      {editingId ? "保存修改" : "创建规则"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedRules.length === 0 ? (
                    <div className="text-center py-12">
                      <Clock size={40} className="mx-auto text-stone-300 mb-3" />
                      <p className="text-stone-400 text-sm" style={{ fontFamily: "'ZCOOL QingKe HuangYou', cursive" }}>
                        还没有定时规则
                      </p>
                      <p className="text-stone-400 text-xs mt-1">
                        创建规则，让环境自动变化
                      </p>
                    </div>
                  ) : (
                    sortedRules.map((rule) => (
                      <motion.div
                        key={rule.id}
                        layout
                        className={`rounded-xl p-3 border-2 transition-all ${
                          rule.enabled
                            ? "bg-white border-green-300"
                            : "bg-stone-50 border-stone-200 opacity-60"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h3
                                className={`font-bold text-sm ${
                                  rule.enabled ? "text-stone-700" : "text-stone-400"
                                }`}
                                style={{ fontFamily: "'ZCOOL QingKe HuangYou', cursive" }}
                              >
                                {rule.name}
                              </h3>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-400">
                                优先级 {rule.priority}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-xs text-stone-500 font-medium">
                                {rule.time}
                              </span>
                              <span className="text-xs text-stone-400">·</span>
                              <span className="text-xs text-stone-500">
                                {getDaysSummary(rule.days)}
                              </span>
                            </div>
                            <p className="text-xs text-stone-400 mt-1.5 truncate">
                              {getEnvSummary(rule)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 ml-2">
                            <button
                              onClick={() => toggleScheduleRule(rule.id)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                rule.enabled
                                  ? "text-green-600 hover:bg-green-50"
                                  : "text-stone-400 hover:bg-stone-100"
                              }`}
                              title={rule.enabled ? "停用" : "启用"}
                            >
                              <Power size={16} />
                            </button>
                            <button
                              onClick={() => handleEditClick(rule)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors"
                              title="编辑"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => deleteScheduleRule(rule.id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                              title="删除"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}

                  {sortedRules.length > 0 && (
                    <p className="text-xs text-stone-400 text-center pt-2">
                      多条规则同时命中时，按优先级从高到低合并环境参数
                    </p>
                  )}
                </div>
              )}
            </div>

            {!showForm && (
              <div className="p-4 border-t border-stone-200 bg-stone-50">
                <button
                  onClick={handleAddClick}
                  className="w-full py-3 rounded-xl text-sm font-bold text-white pixel-btn-primary flex items-center justify-center gap-2 transition-all"
                >
                  <Plus size={18} />
                  新建定时规则
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
