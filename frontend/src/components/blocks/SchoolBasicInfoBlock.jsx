import React from 'react';
import SchoolIdentityHeaderBlock from './SchoolIdentityHeaderBlock';
import SchoolEmblemsBlock from './SchoolEmblemsBlock';
import SchoolIdentityTableBlock from './SchoolIdentityTableBlock';
import SchoolServiceAreaBlock from './SchoolServiceAreaBlock';
import {
  buildDefaultEmblems,
  buildDefaultIdentityRows,
  parseSchoolProfile,
} from './schoolProfileUtils';

/**
 * Legacy all-in-one wrapper kept for backward compatibility.
 * New pages should use the independent sub-blocks:
 * - school_identity_header
 * - school_emblems
 * - school_identity_table
 * - school_service_area
 */
export default function SchoolBasicInfoBlock(props) {
  const { siteSettings } = props;
  const profile = parseSchoolProfile(siteSettings);

  const title = props.title || 'ข้อมูลพื้นฐานโรงเรียน';
  const schoolFullName =
    props.schoolFullName || profile.schoolFullName || siteSettings?.school_name || 'สถานศึกษา';
  const subtitle =
    props.subtitle ||
    profile.subtitle ||
    siteSettings?.school_subtitle ||
    schoolFullName;
  const paliMotto = props.paliMotto || profile.paliMotto || null;
  const serviceLocation =
    props.serviceLocation || profile.serviceLocation || siteSettings?.school_address || '';
  const serviceSchools = Array.isArray(props.serviceSchools)
    ? props.serviceSchools
    : Array.isArray(profile.serviceSchools)
    ? profile.serviceSchools
    : [];

  return (
    <div className="space-y-6 py-4">
      {props.editable && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-2">
            <span>บล็อกข้อมูลโรงเรียนแบบรวม — คลิกปุ่ม &ldquo;แยกเป็นบล็อกย่อย&rdquo; ในแถบตั้งค่าด้านขวาเพื่อแก้ไขทีละส่วนแบบอิสระ</span>
          </div>
        </div>
      )}
      <SchoolIdentityHeaderBlock
        siteSettings={siteSettings}
        badge="ข้อมูลสถานศึกษา"
        title={title}
        subtitle={subtitle}
        schoolFullName={schoolFullName}
        align="center"
      />

      <SchoolEmblemsBlock
        siteSettings={siteSettings}
        title="ตราสัญลักษณ์โรงเรียน"
        subtitle={`เครื่องหมายประจำ${schoolFullName}`}
        captionTitle={`ตราสัญลักษณ์${schoolFullName}`}
        captionSubtitle={paliMotto?.pali || ''}
        schoolFullName={schoolFullName}
        items={buildDefaultEmblems(props, siteSettings)}
      />

      <SchoolIdentityTableBlock
        siteSettings={siteSettings}
        title="ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา"
        rows={buildDefaultIdentityRows(props, siteSettings)}
      />

      {serviceSchools.length > 0 && (
        <SchoolServiceAreaBlock
          siteSettings={siteSettings}
          title="โรงเรียนในเขตพื้นที่บริการ"
          subtitle={`โรงเรียนเครือข่ายในเขตพื้นที่บริการของ${schoolFullName}`}
          location={serviceLocation}
          showCount={true}
          schools={serviceSchools}
          schoolFullName={schoolFullName}
        />
      )}
    </div>
  );
}
