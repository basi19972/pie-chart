import { initializeBlock, useBase, useRecords, Box, Text } from '@airtable/blocks/ui';
import React, { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

function AttendanceChartBlock() {
  const base = useBase();
  const table = base.getTableByName('AUTOMATION REPORT');
  const records = useRecords(table);
  const [selectedSections, setSelectedSections] = useState([]);

  const allSections = Array.from(
    new Set(records.map(r => r.getCellValueAsString('sections')).filter(Boolean))
  );

  const toggleSection = (section) => {
    setSelectedSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  // Prepare data
  const sectionsData = records.map(r => {
    const section = r.getCellValueAsString('sections');
    const strength = Number(r.getCellValue('SECTION STRENGTH')) || 0;
    const present = Number(r.getCellValue('SECTION PRESENT')) || 0;
    const absent = Math.max(strength - present, 0);
    return { section, present, absent };
  });

  const filteredData =
    selectedSections.length === 0
      ? sectionsData
      : sectionsData.filter(s => selectedSections.includes(s.section));

  const totalStrength = filteredData.reduce((sum, s) => sum + s.present + s.absent, 0);
  const totalPresent = filteredData.reduce((sum, s) => sum + s.present, 0);
  const totalAbsent = totalStrength - totalPresent;

  const absentData = filteredData.map(s => ({
    name: s.section,
    value: s.absent,
    color: '#ef4444',
  }));

  const presentData = filteredData.map(s => ({
    name: s.section,
    value: s.present,
    color: '#3b82f6',
  }));

  const chartData = [...absentData.reverse(), ...presentData];
  const strokeStyle = { stroke: '#fff', strokeWidth: 1.2 };

  const summaryData = [
    { name: 'Absent', value: totalAbsent, color: '#ef4444' },
    { name: 'Present', value: totalPresent, color: '#3b82f6' },
  ];

  // 🔹 Smart outer label (symmetric connector)
  const renderSmartLabel = (props) => {
    const RAD = Math.PI / 180;
    const { cx, cy, midAngle, outerRadius, fill, value, name } = props;
    if (value === 0) return null;

    // Calculate vertical position ratio (-1 top → +1 bottom)
    const yRatio = Math.sin(-midAngle * RAD);

    // Symmetric connector rule:
    // shortest near middle (yRatio ≈ 0), longer toward top/bottom (|yRatio| → 1)
    const connectorLength = 30 + Math.pow(Math.abs(yRatio), 1.5) * 30; // 30 → 60 px range

    const sx = cx + outerRadius * Math.cos(-midAngle * RAD);
    const sy = cy + outerRadius * Math.sin(-midAngle * RAD);
    const ex = cx + (outerRadius + connectorLength) * Math.cos(-midAngle * RAD);
    const ey = cy + (outerRadius + connectorLength) * Math.sin(-midAngle * RAD);
    const textAnchor = ex > cx ? 'start' : 'end';
    const labelX = ex + (ex > cx ? 8 : -8);

    return (
      <g>
        <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={fill} strokeWidth={1} />
        <text
          x={labelX}
          y={ey}
          fill={fill}
          textAnchor={textAnchor}
          dominantBaseline="central"
          style={{ fontSize: 12, fontWeight: 600 }}
        >
          {`${name} (${value})`}
        </text>
      </g>
    );
  };

  // Inner ring label
  const renderInnerLabel = (props) => {
    const RAD = Math.PI / 180;
    const { cx, cy, midAngle, innerRadius, outerRadius, value } = props;
    const r = innerRadius + (outerRadius - innerRadius) / 2;
    const x = cx + r * Math.cos(-midAngle * RAD);
    const y = cy + r * Math.sin(-midAngle * RAD);
    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontSize: 14, fontWeight: 'bold' }}
      >
        {value}
      </text>
    );
  };

  return (
    <Box
      padding={4}
      display="flex"
      flexDirection="column"
      alignItems="center"
      backgroundColor="#f9fafb"
      width="100%"
    >
      {/* Header */}
      <Text size="xlarge" marginBottom={3} fontWeight="bold">
        📊 Attendance Overview
      </Text>

      {/* Unified Chart + Filter Panel */}
      <Box
        display="flex"
        flexDirection="row"
        justifyContent="center"
        alignItems="flex-start"
        width="95%"
        backgroundColor="white"
        borderRadius="large"
        boxShadow="0 4px 10px rgba(0,0,0,0.08)"
        padding={4}
      >
        {/* Chart Section */}
        <Box flex="1.5" display="flex" justifyContent="center" alignItems="center">
          <ResponsiveContainer width="100%" height={550}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="46%"
                cy="50%"
                innerRadius={100}
                outerRadius={135}
                startAngle={160}
                endAngle={-200}
                labelLine={false}
                label={renderSmartLabel}
              >
                {chartData.map((e, i) => (
                  <Cell key={`outer-${i}`} fill={e.color} {...strokeStyle} />
                ))}
              </Pie>

              <Pie
                data={summaryData}
                dataKey="value"
                nameKey="name"
                cx="46%"
                cy="50%"
                innerRadius={65}
                outerRadius={99}
                startAngle={160}
                endAngle={-200}
                labelLine={false}
                label={renderInnerLabel}
              >
                {summaryData.map((e, i) => (
                  <Cell key={`inner-${i}`} fill={e.color} {...strokeStyle} />
                ))}
              </Pie>

              <Tooltip
                formatter={(value, name, entry) =>
                  ['Present', 'Absent'].includes(entry.payload.name)
                    ? [`${value}`, `${entry.payload.name}`]
                    : null
                }
              />
            </PieChart>
          </ResponsiveContainer>
        </Box>

        {/* Filter + Summary Column */}
        <Box
          width="260px"
          marginLeft={4}
          display="flex"
          flexDirection="column"
          backgroundColor="transparent"
        >
          {/* 🔹 Summary Moved Here */}
          <Box
            textAlign="center"
            backgroundColor="#f3f4f6"
            borderRadius="large"
            paddingY={2}
            paddingX={3}
            marginBottom={3}
            boxShadow="0 2px 4px rgba(0,0,0,0.05)"
          >
            <Text size="large" fontWeight="bold">
              Total Strength: {totalStrength}
            </Text>
            <Text color="#3b82f6">Present: {totalPresent}</Text>
            <Text color="#ef4444">Absent: {totalAbsent}</Text>
          </Box>

          {/* Filter Section */}
          <Text fontWeight="bold" marginBottom={2} size="small" color="#111827">
            Filter Sections
          </Text>
          <Box
            display="flex"
            flexDirection="column"
            gap="6px"
            flexWrap="wrap"
            style={{ maxHeight: '450px', overflowY: 'auto' }}
          >
            {allSections.map(section => (
              <label
                key={section}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  whiteSpace: 'nowrap',
                  fontSize: '13px',
                  cursor: 'pointer',
                  color: '#374151',
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedSections.includes(section)}
                  onChange={() => toggleSection(section)}
                />
                <Text>{section}</Text>
              </label>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

initializeBlock(() => <AttendanceChartBlock />);
