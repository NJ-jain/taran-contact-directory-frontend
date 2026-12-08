import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { approvalRequestThunk, getUserThunk, updateUserThunk } from "../features/user/userSlice";
import {
  CircleCheckBig,
  CirclePlus,
  Crown,
  Pencil,
  ImagePlus,
  ImageUp,
  X,
  Users,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  Save
} from "lucide-react";
import Cropper from "react-easy-crop";
import getCroppedImg from "../utils/cropImage";
import { shrinkImage, ikUrl, checkImageFile, prepareImageFile } from "../utils/imageUtils";
import {
  createMemberThunk,
  updateMemberThunk,
} from "../features/member/memberSlice";
import Navbar from "./Navbar";
import Avatar from "./Avatar";
import { t } from '../i18n';
import FieldError from './FieldError';
import { checkName, checkEmail, checkPhone, checkAddress, checkDob, checkAbout, collectErrors, serverFieldError, LIMITS } from '../utils/validators';

const CATEGORY_OPTIONS = [
  { value: "ashoka_garden", get label() { return `${t('areas.ashoka_garden')} 🌳`; } },
  { value: "kolar", get label() { return `${t('areas.kolar')} 🏞️`; } },
  { value: "mandideep", get label() { return `${t('areas.mandideep')} 🏭`; } },
  { value: "pansheel_nagar", get label() { return `${t('areas.pansheel_nagar')} 🏘️`; } },
  { value: "mangalvara", get label() { return `${t('areas.mangalvara')} 🕌`; } },
];

const Profile = () => {
  const dispatch = useDispatch();
  const userData = useSelector((state) => state.user.data);
  const loading = useSelector((state) => state.user.loading);
  const error = useSelector((state) => state.user.error);
  const memberLoading = useSelector((state) => state.member.loading);

  const fileInputRef = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [savingBanner, setSavingBanner] = useState(false);
  const [bannerSaveError, setBannerSaveError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [preparingPhoto, setPreparingPhoto] = useState(false);

  // Shows "Preparing photo…" while a slow step (HEIC conversion) runs
  const withPreparing = async (fn) => {
    setPreparingPhoto(true);
    try {
      return await fn();
    } finally {
      setPreparingPhoto(false);
    }
  };

  const [isEditingAboutUs, setIsEditingAboutUs] = useState(false);
  const [aboutUsText, setAboutUsText] = useState("");
  const [approvalRequested, setApprovalRequested] = useState(false);

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [aboutError, setAboutError] = useState(null);
  const [savingAbout, setSavingAbout] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [memberFormError, setMemberFormError] = useState('');

  useEffect(() => {
    dispatch(getUserThunk());
  }, [dispatch]);

  useEffect(() => {
    if (userData?.aboutUs) {
      setAboutUsText(userData.aboutUs);
    }
  }, [userData?.aboutUs]);

  // Format date for HTML date input (YYYY-MM-DD)
  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toISOString().split("T")[0];
    } catch {
      return dateString;
    }
  };

  const handleImagePlusClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Turns a checkImageFile() result into a translated message
  const photoErrorText = (problem) =>
    t(`profile.imageErrors.${problem.code}`, { size: problem.size, limit: problem.limit });

  const handleFileChange = async (event) => {
    const chosen = event.target.files[0];
    event.target.value = ''; // allow choosing the same file again
    if (!chosen) return;
    setPhotoError('');
    // iPhone HEIC photos are converted to JPEG, then we make sure the browser can open the result
    const file = await withPreparing(() => prepareImageFile(chosen));
    const problem = await checkImageFile(file);
    if (problem) {
      setPhotoError(photoErrorText(problem));
      return;
    }
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setBannerSaveError('');
    setSelectedImage(URL.createObjectURL(file));
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    if (selectedImage) URL.revokeObjectURL(selectedImage);
    setSelectedImage(null);
    setBannerSaveError('');
  };

  const onCropComplete = (croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleCropSave = async () => {
    if (!croppedAreaPixels || savingBanner) return;
    setSavingBanner(true);
    setBannerSaveError('');
    try {
      const croppedImage = await getCroppedImg(selectedImage, croppedAreaPixels);
      const result = await dispatch(updateUserThunk({ bannerImage: croppedImage }));
      if (result?.error) throw new Error(result.payload?.message || 'upload failed');
      dispatch(getUserThunk());
      closeModal();
    } catch (err) {
      console.error(t('profile.cropError'), err);
      setBannerSaveError(t('profile.bannerSaveFailed'));
    } finally {
      setSavingBanner(false);
    }
  };

  const handleAboutUsSave = async () => {
    const problem = checkAbout(aboutUsText);
    setAboutError(problem);
    if (problem) return;
    setSavingAbout(true);
    try {
      await dispatch(updateUserThunk({ aboutUs: aboutUsText.trim() })).unwrap();
      setIsEditingAboutUs(false);
    } catch (err) {
      setAboutError(serverFieldError(err).error);
    } finally {
      setSavingAbout(false);
    }
  };

  const handleAddMemberClick = () => {
    setSelectedMember({
      firstName: "",
      lastName: "",
      address: "",
      email: "",
      phoneNumber: "",
      dob: "",
      familyHead: false,
      dp: null,
      dpFile: null,
    });
    setFieldErrors({});
    setIsMemberModalOpen(true);
  };

  const handleEditMemberClick = (member) => {
    const formatted = {
      ...member,
      dob: formatDateForInput(member.dob),
    };
    setSelectedMember(formatted);
    setFieldErrors({});
    setIsMemberModalOpen(true);
  };

  const closeMemberModal = () => {
    if (savingMember) return; // keep the dialog open until the save finishes
    setMemberFormError('');
    setIsMemberModalOpen(false);
    setSelectedMember(null);
    setFieldErrors({});
  };

  const validateFields = () => {
    const m = selectedMember || {};
    const errors = collectErrors({
      firstName: checkName(m.firstName),
      lastName: checkName(m.lastName),
      email: checkEmail(m.email, { required: false }),
      phoneNumber: checkPhone(m.phoneNumber),
      address: checkAddress(m.address),
      dob: checkDob(m.dob),
    });
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Sends the member form and keeps the dialog open (with a spinner) until the server answers.
  // Server validation errors are shown next to the field they belong to.
  const submitMember = async (action) => {
    setSavingMember(true);
    setMemberFormError('');
    try {
      await dispatch(action).unwrap();
      dispatch(getUserThunk());
      setSavingMember(false);
      setIsMemberModalOpen(false);
      setSelectedMember(null);
      setFieldErrors({});
    } catch (err) {
      setSavingMember(false);
      const message = err?.message || t('profile.memberSaveFailed');
      // Older servers send no field: fall back to spotting "email" in the message
      const field = err?.field || (/email/i.test(message) ? 'email' : null);
      if (field) {
        const isDuplicate = err?.code === 'EMAIL_EXISTS' || /already exists/i.test(message);
        setFieldErrors((prev) => ({ ...prev, [field]: isDuplicate ? t('profile.emailExists') : serverFieldError(err).error }));
      } else {
        setMemberFormError(message);
      }
    }
  };

  const handleMemberSave = async () => {
    if (!selectedMember) return;
    if (!validateFields()) return;

    const formData = new FormData();
    if (selectedMember.dpFile) formData.append("dp", selectedMember.dpFile);
    if (selectedMember.firstName) formData.append("firstName", selectedMember.firstName);
    if (selectedMember.lastName) formData.append("lastName", selectedMember.lastName);
    if (selectedMember.address !== undefined) formData.append("address", selectedMember.address);
    if (selectedMember.email !== undefined) formData.append("email", selectedMember.email);
    if (selectedMember.phoneNumber !== undefined) formData.append("phoneNumber", selectedMember.phoneNumber);
    if (selectedMember.dob !== undefined) formData.append("dob", selectedMember.dob);
    formData.append("familyHead", selectedMember.familyHead ? "true" : "false");

    await submitMember(updateMemberThunk({ memberId: selectedMember._id, memberData: formData }));
  };

  const handleMemberCreate = async () => {
    if (!validateFields()) return;

    const formData = new FormData();
    formData.append("firstName", selectedMember.firstName.trim());
    formData.append("lastName", selectedMember.lastName.trim());
    if (selectedMember.address) formData.append("address", selectedMember.address.trim());
    if (selectedMember.email) formData.append("email", selectedMember.email.trim());
    if (selectedMember.phoneNumber) formData.append("phoneNumber", selectedMember.phoneNumber.trim());
    if (selectedMember.dob) formData.append("dob", selectedMember.dob);
    formData.append("familyHead", selectedMember.familyHead ? "true" : "false");

    if (selectedMember.dpFile) {
      formData.append("dp", selectedMember.dpFile);
    }

    await submitMember(createMemberThunk({ memberData: formData }));
  };

  const handleRequestApproval = async () => {
    try {
      await dispatch(approvalRequestThunk()).unwrap();
      setApprovalRequested(true);
      setTimeout(() => setApprovalRequested(false), 5000);
    } catch (err) {
      console.error(t('profile.requestError'), err);
    }
  };

  const membersArray = userData?.membersArray || [];
  const hasUnapprovedMembers = membersArray.some((m) => !m.isApproved);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-slate-50/60 pb-20">
        {/* Loading Overlay */}
        {(loading || memberLoading) && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-center items-center z-50">
            <div className="bg-white rounded-2xl p-6 shadow-2xl flex flex-col items-center">
              <div className="animate-spin rounded-full h-10 w-10 border-3 border-primary-600 border-t-transparent"></div>
              <p className="mt-3 text-gray-700 font-medium text-sm">{t('profile.saving')}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="max-w-5xl mx-auto px-4 pt-6">
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
              {t('common.errorLabel')} {error.message || String(error)}
            </div>
          </div>
        )}

        {userData && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            {/* Profile Hero Card */}
            <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
              {/* Banner Area */}
              <div
                className="relative h-48 sm:h-64 md:h-72 w-full bg-cover bg-center bg-brand-900"
                style={{
                  backgroundImage: userData.banner
                    ? `url('${ikUrl(userData.banner, { w: 1600 })}')`
                    : "none",
                }}
              >
                <div className="absolute inset-0 bg-black/25"></div>

                {/* Banner Change Button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                  accept="image/*"
                />
                <button
                  onClick={handleImagePlusClick}
                  className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-md text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-md"
                  title={t('profile.changeBannerTitle')}
                >
                  <ImagePlus className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('profile.changeBanner')}</span>
                </button>

                {/* Category Pill Selector */}
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md rounded-xl p-1 shadow-md border border-white/50">
                  <select
                    className="bg-transparent text-xs font-bold text-gray-800 focus:outline-none px-2 py-1 cursor-pointer"
                    value={userData.category || ""}
                    onChange={(e) => {
                      const selectedCategory = e.target.value;
                      dispatch(updateUserThunk({ category: selectedCategory }));
                    }}
                  >
                    <option value="">{t('profile.selectArea')}</option>
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Profile Meta & About Us */}
              <div className="p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                      {t('profile.title')}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      {t('profile.accountEmail')} <span className="font-semibold text-gray-800">{userData.email}</span>
                    </p>
                  </div>

                  {hasUnapprovedMembers && (
                    <div>
                      <button
                        onClick={handleRequestApproval}
                        disabled={approvalRequested}
                        className={`inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xs transition-all ${
                          approvalRequested
                            ? "bg-emerald-600"
                            : "bg-primary-600 hover:bg-primary-700"
                        }`}
                      >
                        {approvalRequested ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-1.5" />
                            {t('profile.requestSent')}
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 mr-1.5" />
                            {t('profile.requestApproval')}
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* About Us Section */}
                <div className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center">
                      {t('profile.aboutTitle')}
                    </h3>
                    <button
                      onClick={() => setIsEditingAboutUs(!isEditingAboutUs)}
                      className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center space-x-1"
                    >
                      <Pencil className="w-3.5 h-3.5 mr-1" />
                      {isEditingAboutUs ? t('common.cancel') : t('common.edit')}
                    </button>
                  </div>

                  {isEditingAboutUs ? (
                    <div className="space-y-3 mt-3">
                      <textarea
                        value={aboutUsText}
                        onChange={(e) => { setAboutUsText(e.target.value); setAboutError(null); }}
                        placeholder={t('profile.aboutPlaceholder')}
                        maxLength={LIMITS.aboutMax}
                        aria-invalid={!!aboutError}
                        className={`w-full p-3.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all ${aboutError ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                        rows="3"
                      />
                      <div className="flex items-start justify-between gap-2 -mt-2">
                        <FieldError error={aboutError} />
                        <span className="ml-auto mt-1.5 text-xs text-gray-400">{aboutUsText.length}/{LIMITS.aboutMax}</span>
                      </div>
                      <button
                        onClick={handleAboutUsSave}
                        disabled={savingAbout}
                        className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
                      >
                        {savingAbout ? <span className="w-3.5 h-3.5 mr-1.5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
                        {t('profile.saveAbout')}
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600 leading-relaxed italic bg-gray-50/70 p-4 rounded-2xl border border-gray-100">
                      {userData.aboutUs || t('profile.aboutEmpty')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Family Members Section */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center space-x-2">
                  <Users className="w-5 h-5 text-primary-600" />
                  <h3 className="text-lg font-bold text-gray-900">{t('common.familyMembers')}</h3>
                  <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                    {membersArray.length}
                  </span>
                </div>

                <button
                  onClick={handleAddMemberClick}
                  className="inline-flex items-center px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-md transition-all"
                >
                  <CirclePlus className="w-4 h-4 mr-1.5" />
                  {t('profile.addMember')}
                </button>
              </div>

              {/* Members Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {membersArray.map((member) => (
                  <div
                    key={member._id}
                    className="bg-white rounded-2xl border border-gray-200/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between relative group"
                  >
                    <div>
                      {/* Top Bar: Badges and Edit Button */}
                      <div className="flex items-start justify-between">
                        <Avatar
                          src={member.dp}
                          firstName={member.firstName}
                          lastName={member.lastName}
                          size="lg"
                          className="ring-2 ring-gray-100"
                        />

                        <div className="flex items-center space-x-1.5">
                          {member.familyHead && (
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
                              title={t('common.familyHead')}
                            >
                              <Crown className="w-3 h-3 mr-1 text-amber-500 fill-amber-400" />
                              {t('common.head')}
                            </span>
                          )}
                          <button
                            onClick={() => handleEditMemberClick(member)}
                            className="p-1.5 rounded-lg bg-gray-50 hover:bg-primary-50 text-gray-500 hover:text-primary-600 transition-colors"
                            title={t('profile.editDetails')}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Name and Approval Status */}
                      <div className="mt-3.5">
                        <div className="flex items-center space-x-1.5">
                          <h4 className="text-base font-bold text-gray-900 truncate">
                            {member.firstName} {member.lastName}
                          </h4>
                          {member.isApproved ? (
                            <CircleCheckBig
                              className="w-4 h-4 text-blue-600 flex-shrink-0"
                              title={t('profile.approvedByAdmin')}
                            />
                          ) : (
                            <span
                              className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-medium bg-amber-50 text-amber-700"
                              title={t('admin.overview.pendingApproval')}
                            >
                              <Clock className="w-2.5 h-2.5 mr-0.5 text-amber-600" />
                              {t('common.pending')}
                            </span>
                          )}
                        </div>

                        {/* Details */}
                        <div className="mt-3 space-y-1 text-xs text-gray-500">
                          {member.phoneNumber && (
                            <div className="flex items-center truncate">
                              <Phone className="w-3.5 h-3.5 mr-2 text-gray-400 flex-shrink-0" />
                              <span className="truncate">{member.phoneNumber}</span>
                            </div>
                          )}
                          {member.email && (
                            <div className="flex items-center truncate">
                              <Mail className="w-3.5 h-3.5 mr-2 text-gray-400 flex-shrink-0" />
                              <span className="truncate">{member.email}</span>
                            </div>
                          )}
                          {member.address && (
                            <div className="flex items-center truncate">
                              <MapPin className="w-3.5 h-3.5 mr-2 text-gray-400 flex-shrink-0" />
                              <span className="truncate capitalize">{member.address}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                      <span>{t('common.status')}</span>
                      <span className={member.isApproved ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
                        {member.isApproved ? t('profile.published') : t('profile.pendingReview')}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Add Member Card */}
                <div
                  onClick={handleAddMemberClick}
                  className="bg-white rounded-2xl border-2 border-dashed border-gray-200 hover:border-primary-400 hover:bg-primary-50/20 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[200px]"
                >
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center mb-3">
                    <CirclePlus className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-gray-900">{t('profile.addAnother')}</p>
                  <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
                    {t('profile.addAnotherHint')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {preparingPhoto && (
          <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-lift ring-1 ring-gray-200">
            <span className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-600 border-t-transparent align-[-2px]" />
            {t('profile.preparingPhoto')}
          </div>
        )}

        {/* Photo problem (e.g. HEIC from iPhone): shown above any open dialog */}
        {photoError && (
          <div role="alert" className="fixed bottom-6 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-white p-4 shadow-lift ring-1 ring-red-200 animate-slide-up">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-600">!</span>
              <p className="flex-1 text-sm text-gray-700">{photoError}</p>
              <button onClick={() => setPhotoError('')} className="text-lg leading-none text-gray-400 hover:text-gray-700" aria-label={t('common.close', 'Close')}>×</button>
            </div>
          </div>
        )}

        {/* Banner Crop Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-lg">
              <h3 className="text-base font-bold text-gray-900 mb-3">{t('profile.cropTitle')}</h3>
              <div className="relative w-full h-64 rounded-2xl overflow-hidden bg-gray-900">
                <Cropper
                  image={selectedImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={16 / 9}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>
              {bannerSaveError && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-200">{bannerSaveError}</p>
              )}
              <div className="flex justify-end mt-4 space-x-2">
                <button
                  onClick={closeModal}
                  disabled={savingBanner}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleCropSave}
                  disabled={!croppedAreaPixels || savingBanner}
                  className="px-4 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingBanner ? t('profile.savingBanner') : t('profile.saveBanner')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Member Add / Edit Modal */}
        {isMemberModalOpen && selectedMember && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-center items-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl w-full max-w-lg my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">
                  {selectedMember._id ? t('profile.editMemberTitle') : t('profile.addMemberTitle')}
                </h3>
                <button
                  onClick={closeMemberModal}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Photo Upload Area */}
              <div className="my-5 text-center">
                <div
                  onClick={() => document.getElementById("memberImageInput").click()}
                  className="relative mx-auto w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-gray-300 hover:border-primary-500 cursor-pointer group flex items-center justify-center bg-gray-50"
                >
                  {selectedMember.dp ? (
                    <img
                      src={ikUrl(selectedMember.dp, { w: 192, h: 192 })}
                      alt={t('profile.preview')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-gray-400 group-hover:text-primary-600">
                      <ImageUp className="w-6 h-6 mb-1" />
                      <span className="text-[10px] font-medium">{t('profile.upload')}</span>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-gray-400 mt-2">{t('profile.selectPhoto')}</p>
                <input
                  type="file"
                  id="memberImageInput"
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={async (e) => {
                    const chosen = e.target.files[0];
                    e.target.value = '';
                    if (chosen) {
                      setPhotoError('');
                      const original = await withPreparing(() => prepareImageFile(chosen));
                      const problem = await checkImageFile(original);
                      if (problem) {
                        setPhotoError(photoErrorText(problem));
                        return;
                      }
                      // Shrink to max 1200px JPEG before upload (phone photos are often 3-5 MB)
                      const file = await shrinkImage(original, { maxSize: 1200, quality: 0.82 });
                      const imageUrl = URL.createObjectURL(file);
                      setSelectedMember((prev) => ({
                        ...prev,
                        dp: imageUrl,
                        dpFile: file,
                      }));
                    }
                  }}
                />
              </div>

              {/* Form Inputs */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t('profile.firstNameLabel')}
                    </label>
                    <input
                      type="text"
                      value={selectedMember.firstName || ""}
                      onChange={(e) => {
                        setSelectedMember({ ...selectedMember, firstName: e.target.value });
                        setFieldErrors({ ...fieldErrors, firstName: null });
                      }}
                      maxLength={LIMITS.nameMax}
                      aria-invalid={!!fieldErrors.firstName}
                      className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.firstName ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                      placeholder={t('profile.firstNamePlaceholder')}
                    />
                    <FieldError error={fieldErrors.firstName} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t('profile.lastNameLabel')}
                    </label>
                    <input
                      type="text"
                      value={selectedMember.lastName || ""}
                      onChange={(e) => {
                        setSelectedMember({ ...selectedMember, lastName: e.target.value });
                        setFieldErrors({ ...fieldErrors, lastName: null });
                      }}
                      maxLength={LIMITS.nameMax}
                      aria-invalid={!!fieldErrors.lastName}
                      className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.lastName ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                      placeholder={t('profile.lastNamePlaceholder')}
                    />
                    <FieldError error={fieldErrors.lastName} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('common.phoneNumber')}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={16}
                    value={selectedMember.phoneNumber || ""}
                    onChange={(e) =>
                      { setSelectedMember({ ...selectedMember, phoneNumber: e.target.value }); setFieldErrors({ ...fieldErrors, phoneNumber: null }); }
                    }
                    aria-invalid={!!fieldErrors.phoneNumber}
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.phoneNumber ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                    placeholder={t('profile.phonePlaceholder')}
                  />
                  <FieldError error={fieldErrors.phoneNumber} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('common.emailAddress')}
                  </label>
                  <input
                    type="email"
                    value={selectedMember.email || ""}
                    onChange={(e) =>
                      { setSelectedMember({ ...selectedMember, email: e.target.value }); setFieldErrors({ ...fieldErrors, email: null }); }
                    }
                    aria-invalid={!!fieldErrors.email}
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.email ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                    placeholder={t('profile.emailPlaceholder')}
                  />
                  <FieldError error={fieldErrors.email} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('profile.addressLabel')}
                  </label>
                  <input
                    type="text"
                    value={selectedMember.address || ""}
                    onChange={(e) =>
                      { setSelectedMember({ ...selectedMember, address: e.target.value }); setFieldErrors({ ...fieldErrors, address: null }); }
                    }
                    maxLength={LIMITS.addressMax}
                    aria-invalid={!!fieldErrors.address}
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.address ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                    placeholder={t('profile.addressPlaceholder')}
                  />
                  <FieldError error={fieldErrors.address} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    {t('common.dateOfBirth')}
                  </label>
                  <input
                    type="date"
                    value={selectedMember.dob || ""}
                    onChange={(e) =>
                      { setSelectedMember({ ...selectedMember, dob: e.target.value }); setFieldErrors({ ...fieldErrors, dob: null }); }
                    }
                    min="1900-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    aria-invalid={!!fieldErrors.dob}
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:bg-white ${fieldErrors.dob ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-primary-500'}`}
                  />
                  <FieldError error={fieldErrors.dob} />
                </div>

                {/* Family Head Checkbox */}
                <div className="pt-2">
                  <label className="flex items-center space-x-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!selectedMember.familyHead}
                      onChange={(e) =>
                        setSelectedMember({ ...selectedMember, familyHead: e.target.checked })
                      }
                      className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
                    />
                    <span className="text-xs font-semibold text-gray-700 flex items-center">
                      <Crown className="w-3.5 h-3.5 mr-1 text-amber-500 fill-amber-400" />
                      {t('profile.markHead')}
                    </span>
                  </label>
                </div>
              </div>

              {memberFormError && (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 ring-1 ring-red-200">{memberFormError}</p>
              )}
              {Object.values(fieldErrors).some(Boolean) && !memberFormError && (
                <p role="alert" className="mt-4 text-xs font-medium text-red-600">{t('profile.fixErrors')}</p>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end mt-6 space-x-2 pt-4 border-t border-gray-100">
                <button
                  onClick={closeMemberModal}
                  disabled={savingMember}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={selectedMember._id ? handleMemberSave : handleMemberCreate}
                  disabled={savingMember}
                  aria-busy={savingMember}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-xl shadow-xs transition-colors disabled:opacity-70 disabled:cursor-wait"
                >
                  {savingMember && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  {savingMember ? t('profile.savingMember') : t('profile.saveMember')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Profile;
